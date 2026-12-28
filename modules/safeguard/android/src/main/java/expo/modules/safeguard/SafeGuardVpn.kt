package expo.modules.safeguard

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.VpnService
import android.os.Build
import android.os.ParcelFileDescriptor
import java.io.FileInputStream
import java.io.FileOutputStream
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.InetSocketAddress
import java.nio.ByteBuffer

/**
 * The in-app firewall.
 *
 * It is a DNS-only VPN: the tunnel carries nothing but DNS queries, and every query is answered by
 * the family filter resolver, so a blocked site never resolves and the browser/app cannot open it.
 * Ordinary traffic does not go through the tunnel, so chat, photos and the rest of the app are
 * untouched and speed is unchanged.
 *
 * Honest limits, which the app must also say in its status line:
 *  - it filters by DNS name, so an app that uses its own DNS-over-HTTPS resolver or connects to a
 *    raw IP address is not filtered;
 *  - Android shows its own VPN consent dialog the first time, and the key icon stays in the status
 *    bar while the filter is on;
 *  - the resolver itself (Cloudflare for Families) decides what is blocked.
 */
class SafeGuardVpn : VpnService() {
  companion object {
    const val ACTION_START = "expo.modules.safeguard.VPN_START"
    const val ACTION_STOP = "expo.modules.safeguard.VPN_STOP"
    const val CHANNEL_ID = "safeguard_vpn"
    const val NOTIF_ID = 4711
    const val FAMILY_DNS = "1.1.1.3"      // Cloudflare for Families: malware + adult content blocked
    const val TUN_ADDRESS = "10.111.222.1"

    @Volatile private var running = false
    fun isRunning() = running

    fun start(ctx: Context) {
      val i = Intent(ctx, SafeGuardVpn::class.java).setAction(ACTION_START)
      if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(i) else ctx.startService(i)
    }

    fun stop(ctx: Context) {
      ctx.startService(Intent(ctx, SafeGuardVpn::class.java).setAction(ACTION_STOP))
    }

    /** null when the app may start the tunnel; otherwise the consent screen to show the user. */
    fun consentIntent(ctx: Context): Intent? = prepare(ctx)
  }

  private var tun: ParcelFileDescriptor? = null
  private var worker: Thread? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      shutdown()
      return START_NOT_STICKY
    }
    startInForeground()
    if (tun == null) openTunnel()
    return START_STICKY
  }

  private fun startInForeground() {
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL_ID) == null) {
      val ch = NotificationChannel(CHANNEL_ID, "SafeGuard filter", NotificationManager.IMPORTANCE_LOW)
      ch.description = "Keeps the family site filter on"
      nm.createNotificationChannel(ch)
    }
    val open = Intent(this, Class.forName(packageName + ".MainActivity"))
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    val pi = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    val n: Notification = if (Build.VERSION.SDK_INT >= 26) {
      Notification.Builder(this, CHANNEL_ID)
        .setContentTitle("SafeGuard filter is on")
        .setContentText("Harmful sites are blocked")
        .setSmallIcon(android.R.drawable.ic_lock_lock)
        .setContentIntent(pi)
        .setOngoing(true)
        .build()
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
        .setContentTitle("SafeGuard filter is on")
        .setContentText("Harmful sites are blocked")
        .setSmallIcon(android.R.drawable.ic_lock_lock)
        .setContentIntent(pi)
        .setOngoing(true)
        .build()
    }
    startForeground(NOTIF_ID, n)
  }

  private fun openTunnel() {
    try {
      val dns = InetAddress.getByName(FAMILY_DNS)
      val b = Builder()
        .setSession("SafeGuard family filter")
        .setMtu(1500)
        .addAddress(TUN_ADDRESS, 32)
        .addDnsServer(dns)
        .addRoute(dns, 32)              // only the resolver goes through the tunnel
        .allowFamily(android.system.OsConstants.AF_INET)
      if (Build.VERSION.SDK_INT >= 29) b.setMetered(false)
      val fd = b.establish() ?: return
      tun = fd
      running = true
      val upstream = DatagramSocket()
      protect(upstream)               // keep our own queries out of the tunnel
      upstream.soTimeout = 4000
      worker = Thread { pump(fd, upstream) }.also { it.isDaemon = true; it.start() }
    } catch (e: Throwable) {
      running = false
      shutdown()
    }
  }

  /**
   * Minimal DNS relay: read an IP/UDP packet from the tunnel, swap source and destination, send it to
   * the family resolver over a protected socket, and write the answer back into the tunnel.
   * Only the IP header checksum is recomputed; an IPv4 UDP checksum of 0 means "not computed".
   */
  private fun pump(fd: ParcelFileDescriptor, upstream: DatagramSocket) {
    val input = FileInputStream(fd.fileDescriptor)
    val output = FileOutputStream(fd.fileDescriptor)
    val buf = ByteArray(32767)
    try {
      while (running) {
        val len = input.read(buf)
        if (len <= 0) continue
        val p = ByteBuffer.wrap(buf, 0, len)
        if (len < 28) continue
        val version = (buf[0].toInt() shr 4) and 0xF
        if (version != 4) continue
        val ihl = (buf[0].toInt() and 0xF) * 4
        if (buf[9].toInt() and 0xFF != 17) continue       // UDP only
        val dstPort = ((buf[ihl + 2].toInt() and 0xFF) shl 8) or (buf[ihl + 3].toInt() and 0xFF)
        if (dstPort != 53) continue
        val payload = ByteArray(len - ihl - 8)
        System.arraycopy(buf, ihl + 8, payload, 0, payload.size)
        val dstIp = byteArrayOf(buf[16], buf[17], buf[18], buf[19])
        val srcIp = byteArrayOf(buf[12], buf[13], buf[14], buf[15])
        val srcPort = ((buf[ihl].toInt() and 0xFF) shl 8) or (buf[ihl + 1].toInt() and 0xFF)

        val answer = try {
          val q = DatagramPacket(payload, payload.size, InetAddress.getByAddress(dstIp), 53)
          upstream.send(q)
          val rb = ByteArray(4096)
          val rp = DatagramPacket(rb, rb.size)
          upstream.receive(rp)
          rb.copyOf(rp.length)
        } catch (e: Throwable) { null } ?: continue

        // Build the reply packet: source and destination swapped.
        val total = 20 + 8 + answer.size
        val out = ByteArray(total)
        out[0] = 0x45
        out[2] = ((total shr 8) and 0xFF).toByte(); out[3] = (total and 0xFF).toByte()
        out[8] = 64                            // ttl
        out[9] = 17                            // UDP
        System.arraycopy(dstIp, 0, out, 12, 4) // from the resolver
        System.arraycopy(srcIp, 0, out, 16, 4) // to the app
        val sp = ihl                       // reuse the query's ports, swapped
        out[20] = buf[ihl + 2]; out[21] = buf[ihl + 3]   // src port = 53
        out[22] = buf[ihl]; out[23] = buf[ihl + 1]       // dst port = the app's port
        val ulen = 8 + answer.size
        out[24] = ((ulen shr 8) and 0xFF).toByte(); out[25] = (ulen and 0xFF).toByte()
        System.arraycopy(answer, 0, out, 28, answer.size)
        var sum = 0
        var i = 0
        while (i < 20) { sum += ((out[i].toInt() and 0xFF) shl 8) or (out[i + 1].toInt() and 0xFF); i += 2 }
        while (sum shr 16 != 0) sum = (sum and 0xFFFF) + (sum shr 16)
        val chk = sum.inv() and 0xFFFF
        out[10] = ((chk shr 8) and 0xFF).toByte(); out[11] = (chk and 0xFF).toByte()
        output.write(out, 0, out.size)
      }
    } catch (e: Throwable) {
      // tunnel closed or the thread was stopped
    } finally {
      try { upstream.close() } catch (e: Throwable) {}
    }
  }

  private fun shutdown() {
    running = false
    try { worker?.interrupt() } catch (e: Throwable) {}
    worker = null
    try { tun?.close() } catch (e: Throwable) {}
    tun = null
    stopForeground(true)
    stopSelf()
  }

  override fun onRevoke() = shutdown()

  override fun onDestroy() {
    shutdown()
    super.onDestroy()
  }
}
