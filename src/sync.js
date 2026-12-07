// Runs on a CHILD's phone: applies what the parent set (controls) and reports status back (heartbeat + daily report).
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SG from '../modules/safeguard';
import * as ChatStore from './chatStore';

const dayStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

let lastPin = '';
function apply(c) {
  if (!c) return;
  try {
    if (typeof c.limitMin === 'number') SG.setLimitMinutes(c.limitMin);
    const b = c.bedtime || {};
    SG.setBedtime(!!b.on, typeof b.start === 'number' ? b.start : 1260, typeof b.end === 'number' ? b.end : 420);
    SG.setAppLimits(JSON.stringify(c.appLimits || {}));
    // The parent's block list and approved list have to reach this phone: hiding, launching and
    // the install window are native here, and the same lists drive what the web shows.
    if (Array.isArray(c.blockedApps)) SG.setBlockedApps(c.blockedApps);
    if (Array.isArray(c.approvedApps)) SG.setApprovedApps(JSON.stringify(c.approvedApps));
    SG.setExtraKeywords(c.blockedSites || []);
    SG.setAllowedWords(c.allowedSites || []);
    if (c.pinHash && c.pinHash !== lastPin) { lastPin = c.pinHash; SG.setPinHash(c.pinHash); }
  } catch (e) { /* ignore */ }
}

async function beat(profile, apps, withApps) {
  const day = dayStr();
  let usage = {};
  try { usage = JSON.parse(SG.getAppUsageJson()); } catch (e) { /* ignore */ }
  const label = {};
  apps.forEach((a) => { label[a.p] = a.l; });
  const top = Object.entries(usage).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([p, s]) => ({ p, l: label[p] || p, s }));
  const blockedNow = SG.getBlockedCount();
  const raw = await AsyncStorage.getItem('bb:' + day);
  let base = raw === null ? null : Number(raw);
  if (base === null || base > blockedNow) { base = blockedNow; await AsyncStorage.setItem('bb:' + day, String(base)); }
  // Extra phone state so a parent can see why installing or blocking is not working.
  let own = {};
  try { own = JSON.parse(SG.deviceOwnerInfo() || '{}'); } catch (e) { own = {}; }
  const info = {
    name: profile.name, svc: SG.isServiceEnabled(), admin: SG.isAdminActive(),
    used: SG.getUsedSeconds(), limit: SG.getLimitMinutes(), blocked: blockedNow, lock: SG.getLockReason(), top,
    owner: !!own.owner, notif: !!own.notifAccess, usage,
  };
  if (withApps) info.apps = apps;
  await ChatStore.writeHeartbeat(profile.uid, profile.parentUid, info, day, { used: info.used, blocked: blockedNow - base, top });
}

export function watchChild() {
  let stopCtl = () => {}; let timer = null; let gen = 0;
  const clear = () => { stopCtl(); stopCtl = () => {}; if (timer) clearInterval(timer); timer = null; };
  const off = ChatStore.onAuth(async (u) => {
    const my = ++gen;
    clear();
    if (!u) return;
    let p = null;
    try { p = await ChatStore.getProfile(u.uid); } catch (e) { return; }
    if (my !== gen || !p || p.role !== 'child') return;
    let apps = [];
    try { apps = JSON.parse(SG.getLaunchableApps()); } catch (e) { /* ignore */ }
    const seen = new Set();
    apps = apps.filter((a) => a.pkg && !seen.has(a.pkg) && seen.add(a.pkg)).map((a) => ({ p: a.pkg, l: a.label })).sort((a, b) => a.l.localeCompare(b.l)).slice(0, 200);
    stopCtl = ChatStore.listenControls(u.uid, apply);
    beat(p, apps, true).catch(() => {});
    timer = setInterval(() => { beat(p, apps, false).catch(() => {}); }, 60000);
  });
  return () => { off(); clear(); };
}
