import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, PanResponder, Dimensions, Easing, AccessibilityInfo, FlatList, Image, Linking, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text as RNText,
  TextInput, View, Modal, KeyboardAvoidingView, StatusBar as RNStatusBar, Switch, BackHandler } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import * as Clipboard from 'expo-clipboard';
import Svg, { Circle, Ellipse, Path, Rect, G, Defs, LinearGradient as SvgGradient, Stop, Text as SvgText } from 'react-native-svg';
import { containsProfanity } from './src/filters';
import { Sticker, STICKERS } from './src/stickers';
import { Meme } from './src/memes';
import * as SG from './modules/safeguard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as ChatStore from './src/chatStore';
import * as Notify from './src/notify';
import * as Sync from './src/sync';
import { sha256 } from './src/sha256';
import { unzipText } from './src/unzip';

const AR = {"Home": "الرئيسية", "Chat and groups": "الشات والمجموعات", "Chats, groups and status with your friends": "محادثات ومجموعات وحالات مع أصدقائك", "Block adult sites on this device": "حجب المواقع الإباحية على الجهاز", "Profanity protection": "حماية من الألفاظ السيئة", "Bad words are blocked in chat. Parents can read their children's chats.": "الألفاظ السيئة ممنوعة في الشات. أولياء الأمور يقدروا يقرأوا شات أطفالهم.", "Always on": "شغالة دايماً", "‹ Home": "‹ الرئيسية", "Cancel": "إلغاء", "Parent PIN": "رمز ولي الأمر", "Enter the PIN to change settings.": "أدخل الرمز لتغيير الإعدادات.", "Wrong PIN": "الرمز غلط", "Time is up": "الوقت خلص", "Ask a parent to enter the PIN for 15 more minutes.": "اطلب من ولي الأمر إدخال الرمز لإضافة 15 دقيقة.", "Repeat the PIN": "أعد الرمز", "Enter the same 4 digits again.": "أدخل نفس الأرقام الأربعة مرة تانية.", "Create parent PIN": "إنشاء رمز ولي الأمر", "Choose 4 digits. Only the parent should know it.": "اختر 4 أرقام. ولي الأمر بس هو اللي يعرفها.", "PINs did not match, start again": "الرمزان غير متطابقين، ابدأ من جديد", "Install the APK": "ثبّت التطبيق", "This app needs its Android part. Open it from the installed APK, not Expo Go.": "التطبيق محتاج الجزء الخاص بأندرويد. افتحه من الـ APK المثبّت مش من Expo Go.", "PIN changed": "تم تغيير الرمز", "Time": "الوقت", "Chat": "الشات", "DNS": "DNS", "Protect": "الحماية", "🔓 Lock now": "🔓 قفل الآن", "🔒 Parent": "🔒 ولي الأمر", "left today": "متبقي اليوم", "● Protection on": "● الحماية شغالة", "● Protection off, see Protect tab": "● الحماية متوقفة، شوف تبويب الحماية", "Daily limit": "الحد اليومي", "When time is up the phone shows a PIN screen. Only the parent PIN adds time.": "لما الوقت يخلص التليفون بيعرض شاشة الرمز. رمز ولي الأمر بس هو اللي يزود الوقت.", "Reset today's usage": "تصفير استخدام اليوم", "Harmful pages blocked": "صفحات ضارة تم حجبها", "🔒 PIN needed": "🔒 يلزم الرمز", "Family chat": "شات العائلة", "Your name": "اسمك", "Family code (same on every phone)": "كود العائلة (نفسه على كل تليفون)", "Enter your name.": "اكتب اسمك.", "Choose a different name.": "اختر اسم تاني.", "The family code needs at least 6 letters or numbers.": "كود العائلة لازم يكون 6 حروف أو أرقام على الأقل.", "Join chat": "دخول الشات", "Everyone who types the same code is in the same chat. The parent joins with the same code and can read everything. Pick a code that is hard to guess.": "كل اللي يكتب نفس الكود يبقى في نفس الشات. ولي الأمر يدخل بنفس الكود ويقدر يقرأ كل حاجة. اختار كود صعب التخمين.", "No connection to the chat server.": "مفيش اتصال بسيرفر الشات.", "Loading...": "جاري التحميل...", "Try again": "حاول تاني", "🔒 Leave chat": "🔒 خروج من الشات", "Everyone with the family code, including the parent, can read this chat.": "كل من معه كود العائلة، ومنهم ولي الأمر، يقدر يقرأ الشات.", "Not sent. Check the internet.": "لم يُرسل. تأكد من الإنترنت.", "Not sent: bad language is not allowed here.": "لم يُرسل: الألفاظ السيئة ممنوعة هنا.", "Photo is too big. Pick a smaller one.": "الصورة كبيرة. اختر أصغر.", "File is too big (limit about 500 KB).": "الملف كبير (الحد حوالي 500 كيلوبايت).", "Send": "إرسال", "Choose what to send": "اختر ما ترسله", "Photo": "صورة", "File": "ملف", "Message": "رسالة", "Saved": "تم الحفظ", "Could not save the file": "تعذر حفظ الملف", "DNS filter": "فلتر DNS", "Block adult sites": "حجب المواقع الإباحية", "Works in Chrome, Google, Facebook and every app. About one minute.": "يشتغل في كروم وجوجل وفيسبوك وكل التطبيقات. حوالي دقيقة.", "Copy the filter address": "انسخ عنوان الفلتر", "Copy address": "نسخ العنوان", "Open the network settings": "افتح إعدادات الشبكة", "Find \"Private DNS\" (search for it if needed), choose \"Private DNS provider hostname\".": "دور على \"Private DNS\" (ابحث عنه لو لزم) واختار \"Private DNS provider hostname\".", "Open settings": "فتح الإعدادات", "Paste and Save": "الصق واحفظ", "Long-press the box, tap Paste, then Save.": "اضغط مطولاً على الخانة، اختر لصق، ثم حفظ.", "Check it works": "اتأكد إنه شغال", "Test now": "اختبر الآن", "Tap to test.": "اضغط للاختبار.", "Testing…": "جاري الاختبار…", "No internet, try again when connected.": "مفيش إنترنت، جرب لما تتصل.", "Working: an adult test site was blocked.": "شغال: تم حجب موقع اختبار إباحي.", "Not working yet: the test site still loads. Check steps 2 and 3.": "لسه مش شغال: موقع الاختبار لسه بيفتح. راجع الخطوتين 2 و3.", "Copied": "تم النسخ", "Address copied. Now tap \"Open settings\".": "تم نسخ العنوان. دوس الآن \"فتح الإعدادات\".", "1. Screen monitor": "1. مراقب الشاشة", "Reads on-screen text in all apps and goes back when adult words show up. Also counts screen time everywhere.": "يقرأ النص على الشاشة في كل التطبيقات ويرجع لو ظهرت كلمات إباحية. وكمان بيحسب وقت الشاشة في كل مكان.", "● On": "● شغال", "● Off": "● متوقف", "Android 13 and newer hides this switch for apps installed from a file. First tap \"App info\", the three dots, then \"Allow restricted settings\". After that tap \"Open Accessibility\" and turn on SafeGuard protection.": "أندرويد 13 وأحدث بيخفي المفتاح ده للتطبيقات المثبتة من ملف. اضغط أولاً \"معلومات التطبيق\"، النقاط التلاتة، ثم \"السماح بالإعدادات المقيدة\". بعدها اضغط \"فتح إمكانية الوصول\" وشغّل حماية SafeGuard.", "App info": "معلومات التطبيق", "Open Accessibility": "فتح إمكانية الوصول", "It cannot see pictures or video, so an image-only page can get through, and a normal page may be blocked by mistake.": "مبيشوفش الصور أو الفيديو، فممكن صفحة صور بس تعدي، وممكن صفحة عادية تتحجب بالغلط.", "2. Stop uninstall": "2. منع الحذف", "Makes Android ask for \"deactivate admin\" before SafeGuard can be removed.": "بيخلي أندرويد يطلب \"إلغاء تفعيل المشرف\" قبل ما يتشال SafeGuard.", "Turn on": "تفعيل", "Change PIN": "تغيير الرمز", "A child can still switch things off in Android Settings. Google Family Link on top is the strongest setup.": "الطفل ممكن يطفي حاجات من إعدادات أندرويد. استخدام Google Family Link فوق ده هو الأقوى.", "Sign in": "تسجيل الدخول", "Create account": "إنشاء حساب", "Username (letters, numbers, _)": "اسم المستخدم (حروف وأرقام و _)", "Password": "كلمة المرور", "Phone number (not verified, kept private)": "رقم الهاتف (غير موثّق، يظل خاصاً)", "I am a child": "أنا طفل", "I am a parent": "أنا ولي أمر", "Parent's username (parent signs up first)": "اسم مستخدم ولي الأمر (ولي الأمر يسجّل أولاً)", "Your parent can see your chats. This cannot be changed later.": "ولي أمرك يقدر يشوف شاتك. ده مينفعش يتغير بعدين.", "As a parent you can read the chats of children linked to you.": "كولي أمر تقدر تقرأ شات الأطفال المرتبطين بك.", "New here? Create an account": "جديد هنا؟ أنشئ حساب", "I have an account": "عندي حساب", "Forgot your password? It cannot be reset. Create a new account.": "نسيت كلمة المرور؟ مينفعش تتسترجع. أنشئ حساب جديد.", "Username: 3 to 20 letters, numbers or _.": "اسم المستخدم: من 3 إلى 20 حرف أو رقم أو _.", "Password must be at least 6 characters.": "كلمة المرور 6 أحرف على الأقل.", "Choose a different name or username.": "اختر اسم أو اسم مستخدم تاني.", "Enter your phone number.": "اكتب رقم هاتفك.", "Enter your parent's username.": "اكتب اسم مستخدم ولي أمرك.", "This username is taken.": "اسم المستخدم ده مأخوذ.", "Wrong username or password.": "اسم المستخدم أو كلمة المرور غلط.", "No parent account with that username. The parent must sign up first.": "مفيش حساب ولي أمر بالاسم ده. ولي الأمر لازم يسجّل أولاً.", "No internet connection.": "مفيش إنترنت.", "Something went wrong. Try again.": "حصل خطأ. حاول تاني.", "Chats": "المحادثات", "Monitor": "المراقبة", "Log out": "خروج", "‹ Back": "‹ رجوع", "Your parent can see your chats.": "ولي أمرك يقدر يشوف شاتك.", "Friend's exact username": "اسم مستخدم صديقك بالظبط", "Add": "إضافة", "That is you.": "ده انت.", "No user with exactly this username.": "مفيش مستخدم بالاسم ده بالظبط.", "Friend request sent.": "تم إرسال طلب الصداقة.", "Could not open the chat.": "تعذر فتح المحادثة.", "No chats yet. Type a friend's username above to send a request.": "مفيش محادثات لسه. اكتب اسم مستخدم صديقك فوق لإرسال طلب.", "sent you a friend request": "أرسل لك طلب صداقة", "Accept": "قبول", "Decline": "رفض", "Friend request sent, waiting for a reply": "تم إرسال الطلب، في انتظار الرد", "Waiting for the friend request to be accepted.": "في انتظار قبول طلب الصداقة.", "Read only. You are viewing as a parent.": "للقراءة فقط. أنت تشاهد كولي أمر.", "No chats from your children yet.": "مفيش شات من أطفالك لسه.", "Children linked to you:": "الأطفال المرتبطون بك:", "none yet": "لا أحد بعد", "Message hidden: bad language": "رسالة محجوبة: ألفاظ سيئة", "Groups": "المجموعات", "Status": "الحالة", "New group": "مجموعة جديدة", "Group name": "اسم المجموعة", "Create group": "إنشاء مجموعة", "No groups yet.": "مفيش مجموعات لسه.", "Enter a group name.": "اكتب اسم المجموعة.", "Pick at least one friend.": "اختر صديق واحد على الأقل.", "A group can have 20 people at most.": "المجموعة 20 شخص كحد أقصى.", "Could not create the group.": "تعذر إنشاء المجموعة.", "Pick friends (members cannot be added later):": "اختر الأصدقاء (مينفعش إضافة أعضاء بعد كده):", "Add friends first. Only accepted friends can join a group.": "ضيف أصدقاء الأول. الأصدقاء المقبولين بس يقدروا يدخلوا المجموعة.", "Parents of every child in a group can read it.": "أولياء أمور كل طفل في المجموعة يقدروا يقرأوها.", "Write a status (text only)": "اكتب حالتك (نص فقط)", "Post status": "نشر الحالة", "Text only. Disappears after 24 hours. Your accepted friends and your parent can see it.": "نص فقط. بتختفي بعد 24 ساعة. أصدقاؤك المقبولين وولي أمرك يقدروا يشوفوها.", "No status from friends in the last 24 hours.": "مفيش حالات من الأصدقاء في آخر 24 ساعة.", "Not posted: bad language is not allowed here.": "لم تُنشر: الألفاظ السيئة ممنوعة هنا.", "Not posted. Check the internet.": "لم تُنشر. تأكد من الإنترنت.", "You": "أنت", "Status posts (24h)": "حالات (24 ساعة)"};
Object.assign(AR, {"Filter every device (router)": "فلترة كل الأجهزة (الراوتر)", "Set this once on the Wi-Fi router and every phone, TV, console and laptop on the network is filtered.": "اضبطها مرة واحدة على راوتر الواي فاي وكل موبايل وتلفزيون وجهاز ألعاب ولابتوب على الشبكة يتفلتر.", "Open the router page": "افتح صفحة الراوتر", "Connect to the home Wi-Fi, open http://192.168.1.1 or http://192.168.0.1 in a browser and log in. The password is often on the router sticker.": "اتصل بواي فاي البيت وافتح http://192.168.1.1 أو http://192.168.0.1 في المتصفح وسجل دخول. الباسورد غالبًا مكتوب على ملصق الراوتر.", "Find the DNS settings": "ادخل على إعدادات DNS", "Look under DNS, WAN, Internet or DHCP. Change Automatic to Manual.": "دور في DNS أو WAN أو Internet أو DHCP وغير Automatic إلى Manual.", "Enter the IPv4 addresses": "اكتب عناوين IPv4", "Enter the IPv6 addresses": "اكتب عناوين IPv6", "If your router has no IPv6 DNS field, turn IPv6 off on the router. Otherwise devices can skip the filter.": "لو الراوتر ما فيه خانة IPv6 DNS، اقفل IPv6 من الراوتر، وإلا الأجهزة تتجاوز الفلتر.", "Lock it": "أقفلها", "Change the router admin password. If the router can, block other DNS servers (ports 53 and 853) so devices cannot use their own.": "غير باسورد دخول الراوتر. ولو الراوتر يسمح، امنع أي DNS تاني (المنفذين 53 و853) عشان الأجهزة ما تستخدم DNS خاص بيها.", "Restart the router and check": "أعد تشغيل الراوتر وجرب", "Phones on mobile data are not covered by the router. Keep the Private DNS step on the phone too.": "الموبايل على بيانات الإنترنت ما يمر على الراوتر. خلي خطوة Private DNS على الموبايل كمان.", "Copy": "نسخ", "Copied": "تم النسخ"});
Object.assign(AR, {"Open the child phone": "افتح موبايل الطفل"});
Object.assign(AR, {"Blocked apps": "تطبيقات مقفولة", "A blocked app disappears from the child phone and cannot be opened. This reaches the phone by itself.": "التطبيق المقفول بيختفي من موبايل الطفل ومينفعش يتفتح. ده بيوصل الموبايل لوحده.", "The phone has not sent its app list yet.": "الموبايل لسه مابعتش قايمة التطبيقات."});
Object.assign(AR, {"Phone owner": "مالك التليفون", "Notification access": "الوصول للإشعارات", "Today per app": "النهارده لكل تطبيق", "Time used today against the limit you set for each app.": "الوقت المستخدم النهارده مقابل الحد اللي حددته لكل تطبيق."});
Object.assign(AR, {"Requests": "الطلبات", "Your child asked for these. Allowing an app puts it in their store with an Install button.": "طفلك طلب الحاجات دي. لو سمحت لتطبيق، هيظهر في المتجر بتاعه بزرار تثبيت.", "More time": "وقت زيادة", "An app": "تطبيق", "Allow": "اسمح", "Not now": "مش دلوقتي"});
Object.assign(AR, {"Apps": "التطبيقات", "Settings": "الإعدادات", "Language": "اللغة", "Look": "الشكل", "Dark": "غامق", "Light": "فاتح", "Screen time left today": "الوقت المتبقي النهارده", "Daily limit": "الحد اليومي", "Notifications": "الإشعارات", "On": "شغال", "Off": "متوقف", "Wallpaper": "الخلفية", "Only what your parent allows. Protection cannot be switched off here.": "بس اللي ولي أمرك مسموح بيه. الحماية مينفعش تتقفل من هنا.", "To change any of this, ask your parent for the PIN.": "عشان تغير أي حاجة من دي، اطلب من ولي أمرك الرمز.", "Phone": "التليفون", "Emergency": "طوارئ", "Call": "اتصل", "Call this number now?": "تتصل بالرقم ده دلوقتي؟", "No contacts yet. Ask your parent to add them.": "مفيش أرقام لسه. اطلب من ولي أمرك يضيفهم.", "Only the contacts your parent allowed. Emergency numbers always work.": "بس الأرقام اللي ولي أمرك سمح بيها. أرقام الطوارئ شغالة دايماً.", "Recent apps": "التطبيقات الأخيرة", "Nothing opened yet.": "لسه مفيش حاجة اتفتحت.", "Clear": "مسح", "No other apps on this phone.": "مفيش تطبيقات تانية على التليفون ده.", "Store": "المتجر", "Offline": "من غير نت", "No notifications.": "مفيش إشعارات.", "Controls": "التحكم", "Battery": "البطارية", "Clear sky": "سما صافية", "This device has no flashlight.": "التليفون ده مفيهوش كشاف.", "Volume did not change on this device.": "الصوت م اتغيرش على التليفون ده.", "Screen lock needs SafeGuard as device owner.": "قفل الشاشة محتاج SafeGuard يكون مالك الجهاز.", "This phone has no panel for that.": "التليفون ده مفيهوش لوحة للحاجة دي.", "Not in this build yet.": "لسه مش موجود في النسخة دي."});
Object.assign(AR, {"Family": "العيلة", "Sign in from the Chat tab to manage your family.": "سجل دخول من تبويب الشات عشان تدير العيلة.", "Open Chat": "افتح الشات", "Your parent manages the limits, bedtime and blocked sites for this phone.": "ولي أمرك هو اللي يدير الحدود ووقت النوم والمواقع المحجوبة على الموبايل ده.", "No children linked yet. A child signs up with your username as parent.": "مفيش أطفال مرتبطين لسه. الطفل يسجل حساب ويكتب اسم مستخدمك كولي أمر.", "Child's phone": "موبايل الطفل", "Protection": "الحماية", "Uninstall lock": "قفل الحذف", "Used today": "المستخدم اليوم", "Blocked today": "المحجوب اليوم", "Not reported yet": "لسه ما بعت تقرير", "Daily limit": "الحد اليومي", "Off": "إيقاف", "Bedtime": "وقت النوم", "Start": "البداية", "End": "النهاية", "Phone locks during these hours. A parent PIN gives 30 more minutes.": "الموبايل يتقفل في الساعات دي. PIN ولي الأمر يدي 30 دقيقة زيادة.", "App limits": "حدود التطبيقات", "Search apps": "دور على تطبيق", "Pick an app to set its daily limit.": "اختار تطبيق عشان تحدد وقته اليومي.", "Blocked sites": "مواقع محجوبة", "Allowed sites": "مواقع مسموحة", "Add a site or word": "أضف موقع أو كلمة", "Add": "إضافة", "Allowed sites are never blocked even if a blocked word shows up.": "المواقع المسموحة ما تتحجب حتى لو ظهرت كلمة ممنوعة.", "Child PIN": "PIN الطفل", "New 4-digit PIN": "PIN جديد من 4 أرقام", "Set PIN on child's phone": "غيّر PIN موبايل الطفل", "PIN must be 4 digits.": "الـ PIN لازم يكون 4 أرقام.", "PIN sent to the child phone.": "تم إرسال الـ PIN لموبايل الطفل.", "Weekly report": "التقرير الأسبوعي", "Screen time": "وقت الشاشة", "Daily average": "المتوسط اليومي", "Pages blocked": "صفحات محجوبة", "Most used apps": "أكثر التطبيقات استخدامًا", "No data yet. The child phone reports while SafeGuard is running.": "لسه مفيش بيانات. موبايل الطفل يبعت وSafeGuard شغال.", "Not saved. Check the internet.": "ما اتحفظش. تأكد من الإنترنت.", "Phone not heard from for": "الموبايل ساكت من", "h": "س", "Ask a parent to enter the PIN for 30 more minutes.": "اطلب من ولي الأمر يكتب الـ PIN عشان 30 دقيقة زيادة."});
Object.assign(AR, {"Today": "اليوم", "Yesterday": "أمس", "Reply": "رد", "Copy": "نسخ", "Delete for everyone": "حذف للجميع", "This message was deleted": "تم حذف هذه الرسالة", "Copied": "تم النسخ"});
Object.assign(AR, {"No internet connection": "مفيش اتصال بالإنترنت", "No messages yet. Say hi 👋": "مفيش رسائل لسه. ابدأ بالسلام 👋", "No chat matches your search.": "مفيش محادثة مطابقة لبحثك.", "Send later": "ابعت بعدين", "Code, files and safety checks": "كود وملفات وفحص الأمان", "Ask me anything": "اسألني أي حاجة", "Code, files, or a message that looked strange. Send a .txt, .html, .json or a whole .zip and I read what is inside.": "كود، ملفات، أو رسالة شكلها غريب. ابعت ملف .txt أو .html أو .json أو .zip وأنا أقرأ اللي جواه.", "The AI is not switched on yet. It needs a free key on the server.": "الذكاء الاصطناعي لسه مش متشغل. محتاج مفتاح مجاني على السيرفر.", "SafeGuard AI is writing…": "SafeGuard AI بيكتب…"});
Object.assign(AR, {"Make a picture": "اعمل صورة", "New picture": "صورة جديدة", "Edit a photo": "عدّل صورة", "Remove something": "شيل حاجة من الصورة", "Choose photo": "اختار صورة", "Describe it": "اكتب المطلوب", "Create": "اعملها", "Picture making is not switched on yet.": "صناعة الصور لسه مش متشغلة.", "Pick a photo first.": "اختار صورة الأول.", "Allow photos to use this.": "اسمح بالوصول للصور عشان تستخدمها.", "Photo up to 8 MB.": "الصورة لحد 8 ميجا.", "Here is your picture.": "دي الصورة بتاعتك.", "Making the picture…": "بجهز الصورة…", "Could not make that image. Try again.": "مقدرتش أعمل الصورة. جرب تاني.", "That request is not allowed.": "الطلب ده مش مسموح."});
Object.assign(AR, {"This link looks unsafe": "اللينك ده شكله خطر", "Don't send": "متبعتوش", "Send anyway": "ابعت على أي حال", "Do not send it if you are not sure.": "لو مش متأكد، متبعتهوش."});
Object.assign(AR, {"What is in this photo?": "إيه اللي في الصورة دي؟"});
Object.assign(AR, {"This link is safe": "اللينك ده آمن", "This link is harmful": "اللينك ده خطر", "Not sure about this link": "مش متأكد من اللينك ده", "Checking…": "بفحص…"});
let LANG = 'en';
const tr = (x) => { if (LANG !== 'ar' || typeof x !== 'string') return x; const t = x.trim(); const v = AR[t]; return v ? x.replace(t, v) : x; };
const Text = ({ children, ...p }) => <RNText {...p}>{React.Children.map(children, (e) => (typeof e === 'string' ? tr(e) : e))}</RNText>;

const DNS_HOST = 'family-filter-dns.cleanbrowsing.org';
const PARENT_MINUTES = 3; // parent mode closes by itself after this long
const SAFE_TOP = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 24) : 0;
const { width: WIN_W, height: WIN_H } = Dimensions.get('window');
// Reduced motion: the phone's own setting decides, so slides become short fades.
let REDUCE = false;
try { if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
try { AccessibilityInfo.isReduceMotionEnabled().then((v) => { REDUCE = !!v; }).catch(() => { }); } catch (e) { }
const MOT = (ms) => (REDUCE ? Math.min(120, ms) : ms);
const EASE_OUT = Easing.bezier(0.22, 0.8, 0.24, 1);
const APress = Animated.createAnimatedComponent(Pressable);
function useTap(scale = 0.96) {
  const v = useRef(new Animated.Value(1)).current;
  const to = (t, d) => Animated.timing(v, { toValue: t, duration: MOT(d), easing: EASE_OUT, useNativeDriver: !WEB }).start();
  return [v, () => to(scale, 90), () => to(1, 170)];
}
const TOOL_TOP = Platform.OS === 'ios' ? 54 : SAFE_TOP + 8;
const PAGE_TOP = SAFE_TOP + 56;
// Expo Go / no native module: run in preview mode instead of showing a dead-end screen
const PREVIEW = Platform.OS !== 'web' && !SG.available;

// ---------- small building blocks ----------
const ICONS = {
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  chat: 'M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 20.5l1.6-5A8.5 8.5 0 1 1 21 11.5z',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18',
  shield: 'M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z',
  status: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  groups: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2.5 20c0-3.3 2.9-6 6.5-6s6.5 2.7 6.5 6 M16 4.3a3.5 3.5 0 0 1 0 6.4 M18 14.2c2 .7 3.5 2.6 3.5 5.8',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  plus: 'M12 5v14M5 12h14',
  dots: 'M5 12h.01M12 12h.01M19 12h.01',
  up: 'M12 19V5M5 12l7-7 7 7',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4',
  lock: 'M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  del: 'M21 5H9l-6 7 6 7h12z M16 9l-5 6 M11 9l5 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4z M12 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  send: 'M3 20l18-8L3 4l2 6.5 9 1.5-9 1.5z',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M19 12l2-1.5-2-3.5-2.3.8a7 7 0 0 0-1.7-1L14.5 4h-4l-.5 2.8a7 7 0 0 0-1.7 1L6 7 4 10.5 6 12l-2 1.5L6 17l2.3-.8a7 7 0 0 0 1.7 1l.5 2.8h4l.5-2.8a7 7 0 0 0 1.7-1L19 17l2-3.5z',
  reply: 'M10 8V4l-7 7 7 7v-4c6 0 9 2 11 6 0-7-4-12-11-12z',
  clip: 'M20.5 11.5l-8 8a5 5 0 0 1-7.1-7.1l8.5-8.5a3.4 3.4 0 0 1 4.8 4.8l-8.5 8.5a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9',
  mic: 'M12 3.5a3 3 0 0 1 3 3v4.5a3 3 0 0 1-6 0V6.5a3 3 0 0 1 3-3z M6 11a6 6 0 0 0 12 0 M12 17v3.5',
  'Call this number now?': 'تتصل بالرقم ده دلوقتي؟',
  'Cancel': 'إلغاء',
  'Call': 'اتصال',
  'Chat': 'الشات',
  'Phone': 'التليفون',
  'Apps': 'التطبيقات',
  'Store': 'المتجر',
  'Offline': 'من غير نت',
  'left today': 'فاضل النهارده',
  'No other apps on this phone.': 'مفيش تطبيقات تانية على الموبايل.',
  'Apps your parent allowed. Installing needs the parent PIN.': 'التطبيقات اللي والدك سمح بيها. التثبيت محتاج رقم والدك السري.',
  'Nothing waiting. Ask your parent to add an app.': 'مفيش حاجة مستنية. اطلب من والدك يضيف تطبيق.',
  'Install': 'تثبيت',
  'Apps already on this phone are in the app list.': 'التطبيقات اللي على الموبايل موجودة في قائمة التطبيقات.',
  'Settings': 'الإعدادات',
  'Only what your parent allows. Protection cannot be switched off here.': 'بس اللي والدك سمح بيه. مينفعش تقفل الحماية من هنا.',
  'Language': 'اللغة',
  'Look': 'الشكل',
  'Light': 'فاتح',
  'Dark': 'غامق',
  'Screen time left today': 'وقت الشاشة الفاضل النهارده',
  'Daily limit': 'الحد اليومي',
  'Notifications': 'الإشعارات',
  'On': 'مفتوح',
  'Off': 'مقفول',
  'To change any of this, ask your parent for the PIN.': 'عشان تغيّر أي حاجة من دي، اطلب من والدك الرقم السري.',
  'Only the contacts your parent allowed. Emergency numbers always work.': 'بس الأرقام اللي والدك سمح بيها. أرقام الطوارئ شغالة دايمًا.',
  'Emergency': 'طوارئ',
  'No contacts yet. Ask your parent to add them.': 'مفيش أرقام لسه. اطلب من والدك يضيفهم.',
  'Recent apps': 'التطبيقات الأخيرة',
  'Nothing opened yet.': 'لسه مفتحتش حاجة.',
  'Clear': 'مسح',
  'No notifications.': 'مفيش إشعارات.',
  'Clear all': 'مسح الكل',
  'Your parent decides which apps can show notifications here.': 'والدك هو اللي بيحدد التطبيقات اللي تظهر إشعاراتها هنا.',
  'Copied': 'تم النسخ',
  'Apps the child cannot open': 'تطبيقات ممنوعة على الطفل',
  'Picked apps disappear from the phone. Untick to give one back.': 'التطبيقات المختارة تختفي من الموبايل. شيل العلامة عشان ترجعها.',
  'Save': 'حفظ',
  '3. Locked home (Device Owner)': '٣. الشاشة المقفولة (Device Owner)',
  'Turns SafeGuard into the phone itself for the child: its own home screen and app grid, no stock Android shell, no uninstall, and no way out without the parent PIN.': 'بيخلي SafeGuard هو الموبايل نفسه للطفل: شاشة رئيسية وقائمة تطبيقات خاصة بيه، من غير واجهة أندرويد الأصلية، ومفيش حذف للتطبيق، ومفيش خروج من غير رقم والدك.',
  'Device owner': 'مالك الجهاز',
  'Not set up': 'مش متفعل',
  'This is a one-time setup on a freshly reset phone, from a computer with adb. The app cannot give itself this power, by design.': 'دي خطوة مرة واحدة على موبايل متفرمت، من كمبيوتر فيه adb. التطبيق مينفعش يدّي نفسه الصلاحية دي، وده مقصود.',
  'Copy': 'نسخ',
  'App info': 'بيانات التطبيق',
  'Home app': 'تطبيق الشاشة الرئيسية',
  'Yes': 'أيوه',
  'No': 'لأ',
  'Locked home for the child': 'الشاشة المقفولة للطفل',
  'Kiosk lock': 'قفل الكشك',
  'Locked': 'مقفول',
  'Open': 'مفتوح',
  'Turn child home off': 'اقفل شاشة الطفل',
  'Turn child home on': 'افتح شاشة الطفل',
  'Start kiosk': 'ابدأ القفل',
  'Stop kiosk': 'أوقف القفل',
  'Apps to block': 'تطبيقات ممنوعة',
  'The device lock screen itself cannot be replaced without a custom ROM; this can only switch it off so the child lands straight in SafeGuard.': 'شاشة قفل الموبايل نفسها مينفعش تتغير من غير روم مخصص؛ ده بيقفلها بس عشان الطفل يدخل على SafeGuard على طول.',
  'Remove device owner': 'شيل ملكية الجهاز',
  'Remove device owner?': 'تشيل ملكية الجهاز؟',
  'The phone goes back to normal Android and the child home stops. You can set it up again later.': 'الموبايل يرجع أندرويد عادي وشاشة الطفل تقف. تقدر تفعلها تاني بعدين.',
  'Remove': 'شيل',
  'Store, calls and notifications': 'المتجر والمكالمات والإشعارات',
  'App store': 'متجر التطبيقات',
  'The child can never open the Play Store freely. Each install needs your OK first.': 'الطفل مينفعش يفتح Play Store براحته. كل تثبيت محتاج موافقتك الأول.',
  'Waiting for your OK': 'مستني موافقتك',
  'Allow 10 minutes': 'اسمح ١٠ دقايق',
  'Package name, e.g. com.duolingo': 'اسم الحزمة، مثال com.duolingo',
  'Allow install': 'اسمح بالتثبيت',
  'Close store': 'اقفل المتجر',
  'Calls': 'المكالمات',
  'Only these contacts can call or be called. Emergency numbers always work.': 'الأرقام دي بس اللي تتصل وتتصل بيها. أرقام الطوارئ شغالة دايمًا.',
  'Name': 'الاسم',
  'Number': 'الرقم',
  'Add contact': 'ضيف رقم',
  'Grant call permissions': 'امنح صلاحيات المكالمات',
  'Stop call guard': 'أوقف حماية المكالمات',
  'Start call guard': 'شغّل حماية المكالمات',
  'Blocking an incoming call from a number that is not on the list is best-effort: Android lets the phone ring first, and some phones do not allow it at all.': 'منع مكالمة جاية من رقم مش في القائمة بيحصل على قد ما نقدر: أندرويد بيخلي الموبايل يرن الأول، وفيه موبايلات مش بتسمح بيها خالص.',
  'Notification shade': 'لوحة الإشعارات',
  'This device has no flashlight.': 'الجهاز ده مفيش فيه كشاف.',
  'This phone has no panel for that.': 'التليفون ده مفيش فيه لوحة لكده.',
  'Not in this build yet.': 'لسه مش موجود في النسخة دي.',
  'Screen lock needs SafeGuard as device owner.': 'قفل الشاشة محتاج SafeGuard يكون مالك الجهاز.',
  'Volume did not change on this device.': 'الصوت متغيرش على الجهاز ده.',
  'Connected. The child sees notifications inside SafeGuard.': 'متوصلة. الطفل بيشوف الإشعارات جوه SafeGuard.',
  'Not connected yet. Turn on SafeGuard in notification access so the shade shows real notifications.': 'مش متوصلة لسه. فعّل SafeGuard في صلاحية الوصول للإشعارات عشان اللوحة تعرض إشعارات حقيقية.',
  'Open notification access': 'افتح صلاحية الإشعارات',
};
function Icon({ name, size = 24, color, sw = 1.9 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color || T.text} strokeWidth={name === 'dots' ? 3.6 : sw} strokeLinecap="round" strokeLinejoin="round">
      <Path d={ICONS[name]} />
    </Svg>
  );
}
function Glass({ style, children, flush }) {
  return (
    <View style={[s.glass, style]}>
      <View style={flush ? null : s.glassInner}>{children}</View>
    </View>
  );
}
function Btn({ title, onPress, kind, small, disabled }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [s.btn, kind === 'ghost' && s.btnGhost, small && s.btnSmall, (pressed || disabled) && { opacity: 0.55 }]}>
      <Text style={[s.btnText, kind === 'ghost' && { color: T.accent }, small && { fontSize: 15 }]}>{title}</Text>
    </Pressable>
  );
}
const fmtMin = (sec) => `${Math.floor(sec / 60)}m`;

// The signed-in uid, so a lock screen can send a request without threading it through.
let MY_UID = '';

// On the lock screen the child has no way out except the PIN, so give them one honest path:
// ask the parent for more time. A failed send says so instead of looking like it worked.
function AskMore({ minutes }) {
  const [state, setState] = useState('');
  const mins = minutes || 15;
  return (
    <View style={{ alignItems: 'center', marginTop: 14 }}>
      <Pressable
        onPress={async () => {
          if (state === 'sending' || state === 'sent') return;
          setState('sending');
          try {
            if (!MY_UID) throw new Error('no user');
            await ChatStore.askParent(MY_UID, { id: 't' + Date.now(), kind: 'time', minutes: mins, pkg: '', name: mins + ' minutes' });
            setState('sent');
          } catch (e) { setState('failed'); }
        }}
        style={({ pressed }) => [{ paddingHorizontal: 20, paddingVertical: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.92)', borderWidth: 1, borderColor: 'rgba(58,42,42,.14)' }, pressed && { opacity: 0.75 }]}>
        <Text style={{ color: '#3A2A2A', fontSize: 15, fontWeight: '700' }}>Ask your parent for {mins} more minutes</Text>
      </Pressable>
      {state === 'sending' ? <Text style={{ color: '#8A7370', fontSize: 13, marginTop: 8 }}>Sending…</Text> : null}
      {state === 'sent' ? <Text style={{ color: '#1F8A5B', fontSize: 13, marginTop: 8 }}>Sent. Your parent will see it.</Text> : null}
      {state === 'failed' ? <Text style={{ color: '#E5484D', fontSize: 13, marginTop: 8 }}>Not sent. Check the internet.</Text> : null}
    </View>
  );
}

// ---------- PIN pad ----------
function PinPad({ title, subtitle, onDone, onCancel, error, tone, extra }) {
  const [v, setV] = useState('');
  const press = (k) => {
    if (k === '<') return setV((x) => x.slice(0, -1));
    if (v.length >= 4) return;
    const n = v + k;
    setV(n);
    if (n.length === 4) setTimeout(() => { onDone(n); setV(''); }, 120);
  };
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '<'];
  const rise = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (WEB) Animated.timing(rise, { toValue: 0, duration: 280, useNativeDriver: false }).start();
    else Animated.spring(rise, { toValue: 0, useNativeDriver: true, speed: 14, bounciness: 6 }).start();
  }, []);
  // The child shell asks in its own palette: warm cream glass over whatever is behind it,
  // not the parent app's dark sheet. Same pad, same PIN, one system.
  const kid = tone === 'kid';
  const ink = kid ? '#3A2A2A' : T.text;
  const subInk = kid ? '#8A7370' : T.sub;
  const keyBg = kid ? 'rgba(255,255,255,.92)' : T.fill;
  const keyEdge = kid ? 'rgba(58,42,42,.10)' : 'transparent';
  const pad = (
    <Animated.View style={[s.pinWrap, kid && { padding: 24 }, { transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [0, 360] }) }], opacity: rise.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}>
      <Icon name="lock" size={34} color={ink} />
      <Text style={[s.pinTitle, { color: ink }]}>{title}</Text>
      <Text style={[s.sub, { textAlign: 'center', color: subInk }]}>{subtitle}</Text>
      <View style={s.dots}>{[0, 1, 2, 3].map((i) => <View key={i} style={[s.dot, { borderColor: ink }, i < v.length && { backgroundColor: ink }]} />)}</View>
      {!!error && <Text style={s.err}>{error}</Text>}
      <View style={s.pad}>
        {keys.map((k, i) => (
          <Pressable key={i} disabled={!k} onPress={() => press(k)} style={({ pressed }) => [s.key, { backgroundColor: k === '<' ? 'transparent' : keyBg, borderWidth: kid ? 1 : 0, borderColor: keyEdge }, !k && { opacity: 0 }, pressed && { opacity: 0.55, transform: [{ scale: 0.96 }] }]}>
            {k === '<' ? <Icon name="del" size={26} color={ink} /> : <Text style={[s.keyText, { color: ink }]}>{k}</Text>}
          </Pressable>
        ))}
      </View>
      {onCancel && (kid
        ? <Pressable onPress={onCancel} style={({ pressed }) => [{ paddingHorizontal: 22, paddingVertical: 11, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.85)', borderWidth: 1, borderColor: 'rgba(58,42,42,.12)' }, pressed && { opacity: 0.7 }]}><Text style={{ color: ink, fontSize: 15, fontWeight: '600' }}>{tr('Cancel')}</Text></Pressable>
        : <Btn title={tr('Cancel')} kind="ghost" small onPress={onCancel} />)}
      {extra || null}
    </Animated.View>
  );
  if (!kid) return pad;
  return (
    <View style={{ flex: 1 }}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,247,240,.38)' }]} />
      {!WEB && <BlurView intensity={44} tint="light" style={StyleSheet.absoluteFill} />}
      {WEB ? <View style={[StyleSheet.absoluteFill, { backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' }]} /> : null}
      {pad}
    </View>
  );
}

// ---------- root ----------
function MessageNotifier() {
  useEffect(() => {
    const ready = Notify.init();
    let stop = () => {}; let gen = 0;
    const off = ChatStore.onAuth(async (u) => {
      const my = ++gen;
      stop(); stop = () => {};
      if (!u) return;
      await ready;
      Notify.registerServerPush(() => ChatStore.getIdToken());
      const t = await Notify.registerPush();
      if (my !== gen) return;
      if (t) { try { await ChatStore.saveToken(u.uid, t); return; } catch (e) { /* fall back to the local watcher */ } }
      stop = ChatStore.watchIncoming(u.uid, (e) => {
        if (e.request) { Notify.show(e.from, 'sent you a friend request', null); return; }
        const m = e.m;
        const text = m.kind === 'image' ? '📷 Photo' : m.kind === 'audio' ? '🎤 Voice note' : m.kind === 'file' ? '📄 ' + (m.fileName || 'File')
          : containsProfanity(m.text || '') ? 'Message hidden: bad language' : (m.text || '');
        if (e.kind === 'group') Notify.show(e.title, e.from + ': ' + text, e.chatId);
        else Notify.show(e.from || e.title, text, e.chatId);
      });
    });
    return () => { gen++; off(); stop(); };
  }, []);
  return null;
}
function Toast() {
  const [t, setT] = useState(null);
  useEffect(() => {
    let h;
    const off = Notify.onToast((x) => { setT(x); clearTimeout(h); h = setTimeout(() => setT(null), 4500); });
    return () => { off(); clearTimeout(h); };
  }, []);
  if (!t) return null;
  return (
    <Pressable onPress={() => setT(null)} style={{ position: 'absolute', top: 12, left: 12, right: 12, zIndex: 999, backgroundColor: 'rgba(30,30,30,0.96)', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' }}>
      <RNText style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>{t.title}</RNText>
      <RNText numberOfLines={2} style={{ color: '#ddd', fontSize: 13, marginTop: 2 }}>{t.body}</RNText>
    </Pressable>
  );
}
function ChildSync() {
  useEffect(() => (Platform.OS === 'web' || !SG.available ? undefined : Sync.watchChild()), []);
  return null;
}
export default function Root() {
  return <DesignHost>{() => <>{Platform.OS === 'web' ? <MessageNotifier /> : null}<ChildSync /><Toast /><ProfileHost />{Platform.OS === 'web' ? <WebApp /> : <NativeWebApp />}</>}</DesignHost>; }

function WebApp() {
  const [tab, setTab] = useState('home');
  useBackLayer(tab !== 'home', () => setTab('home'), tab === 'chat' ? 'c' : 'o');
  const [csec, setCsec] = useState('chats');
  const [inRoom, setInRoom] = useState(false);
  const [chatKey, setChatKey] = useState(0);
  const [theme, setTheme] = useState(WEB ? 'light' : 'dark');
  const [lang, setLang] = useState('en');
  LANG = lang; T = PAL[theme]; s = STYLES[theme];
  useEffect(() => { AsyncStorage.getItem('lang').then((v) => { if (v === 'ar' || v === 'en') setLang(v); }); AsyncStorage.getItem(TK).then((v) => { if (v === 'light' || v === 'dark') setTheme(v); }); }, []);
  useEffect(() => { if (typeof document !== 'undefined') { document.documentElement.dir = 'ltr'; document.body.style.backgroundColor = theme === 'dark' ? '#000' : (WEB ? '#E6ECF4' : '#fff'); } }, [theme]);
  const toggleLang = () => { const n = lang === 'ar' ? 'en' : 'ar'; setLang(n); AsyncStorage.setItem('lang', n); };
  const toggleTheme = () => { const n = theme === 'dark' ? 'light' : 'dark'; setTheme(n); AsyncStorage.setItem(TK, n); };
  const needParent = (fn) => { if (typeof window === 'undefined' || window.confirm(tr('Log out') + '?')) fn(); };
  const [authUser, setAuthUser] = useState(undefined);
  const unseenN = useUnseenCount(authUser ? authUser.uid : null);
  const [splash, setSplash] = useState(true);
  const [kidPin, setKidPin] = useState(null);
  const [kidErr, setKidErr] = useState('');
  const kidNeedParent = (fn) => { setKidErr(''); setKidPin(() => fn); };
  useEffect(() => { const t = setTimeout(() => setSplash(false), 1700); const u = ChatStore.onAuth((x) => setAuthUser(x || null)); return () => { clearTimeout(t); u && u(); }; }, []);
  useEffect(() => {
    MY_UID = authUser ? authUser.uid : '';
    if (!authUser) return undefined;
    let prof = null; let busy = false;
    const key = 'sg_sched_' + authUser.uid;
    const tick = async () => {
      if (busy) return; busy = true;
      try {
        const raw = await AsyncStorage.getItem(key); const q = raw ? JSON.parse(raw) : [];
        const now = Date.now(); const due = q.filter((x) => x.at <= now && !x.serverId); q.forEach((x) => { if (x.serverId && x.at + 120000 < now) x.done = true; });
        if (due.length) {
          if (!prof) prof = await ChatStore.getProfile(authUser.uid);
          for (const x of due) { if (!containsProfanity(x.text)) { try { await ChatStore.sendMessage(x.chatId, prof, { text: x.text }, x.text.slice(0, 60), x.kind); } catch (e) { x.at = now + 60000; continue; } } x.done = true; }
        }
        await AsyncStorage.setItem(key, JSON.stringify(q.filter((x) => !x.done)));
      } catch (e) { /* retry next tick */ }
      busy = false;
    };
    const t = setInterval(tick, 15000); tick();
    return () => clearInterval(t);
  }, [authUser]);
  if (splash || authUser === undefined) return <Shell theme={theme} hideTools><Splash /></Shell>;
  if (!authUser) return <Shell theme={theme} onToggleTheme={toggleTheme} lang={lang} onToggleLang={toggleLang}><View style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' }}><AuthScreen /></View></Shell>;
  if (childHome) {
    const leave = () => kidNeedParent(() => { SG.setChildHome(false); SG.stopKiosk(); SG.setImmersive(false); setChildHome(false); setChildTab(null); });
    const gate = !!kidPin ? (
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 300, elevation: 300 }}>
        <PinPad tone="kid" title={tr('Parent PIN')} subtitle={tr('Enter the PIN to change settings.')} error={kidErr}
          onCancel={() => setKidPin(null)}
          onDone={(p) => { if (SG.checkPin(p)) { const fn = kidPin; setKidPin(null); setKidErr(''); setTimeout(fn, 50); } else setKidErr(tr('Wrong PIN')); }} />
      </View>
    ) : null;
    if (childTab) {
      const CK = theme === 'dark' ? KIDPAL.dark : KIDPAL.light;
      return (
        <View style={{ flex: 1, backgroundColor: CK.bg }}>
          <StatusBar hidden />
          <View style={{ paddingTop: SAFE_TOP + 8, paddingHorizontal: 12, paddingBottom: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: CK.card, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: CK.border }}>
              <Pressable onPress={() => setChildTab(null)} style={({ pressed }) => [{ width: 36, height: 36, borderRadius: 12, backgroundColor: CK.card2, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.7, transform: [{ scale: 0.96 }] }]}>
                <Icon name="back" size={19} color={CK.text} />
              </Pressable>
              <Text style={{ color: CK.text, fontSize: 17, fontWeight: '800' }}>{childTab === 'chat' ? tr('Chat and groups') : brand()}</Text>
            </View>
          </View>
          <View style={{ flex: 1 }}>{childTab === 'chat' && <Chat needParent={kidNeedParent} onRoom={() => { }} sec="chats" onHome={() => setChildTab(null)} />}</View>
          {gate}
        </View>
      );
    }
    return (
      <View style={{ flex: 1 }}>
        <StatusBar hidden />
        <ChildHome info={info} uid={authUser.uid} needParent={kidNeedParent} lang={lang} onLang={toggleLang} theme={theme} onTheme={toggleTheme} onOpen={(t) => setChildTab(t)} onExit={leave} />
        {gate}
      </View>
    );
  }

  return (
    <Shell theme={theme} onToggleTheme={toggleTheme} lang={lang} onToggleLang={toggleLang} hideTools={inRoom && tab === 'chat'}>
      <View style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        <View style={{ flex: 1 }}>
          {tab === 'home' && <ScrollView contentContainerStyle={s.page}><Text style={s.h1}>{brand()}</Text><HomeStats /><HomeCards onGo={setTab} /></ScrollView>}
          {tab === 'settings' && <SettingsScreen theme={theme} onToggleTheme={toggleTheme} lang={lang} onToggleLang={toggleLang} />}
          {tab === 'chat' && <Chat key={chatKey} needParent={needParent} onRoom={setInRoom} sec={csec} onHome={() => setTab('home')} />}
          {tab === 'family' && <Family onGo={setTab} />}
          {tab === 'dns' && <WebDns />}
        </View>
        {!(inRoom && tab === 'chat') && <CrystalNav key="w" badges={{ status: unseenN }} tabs={[['home', 'home', 'Home'], ['chats', 'chat', 'Chats'], ['status', 'status', 'Status'], ['family', 'groups', 'Family'], ['dns', 'globe', 'DNS'], ['settings', 'gear', 'Settings']]} tab={tab === 'chat' ? csec : tab} onTab={(k) => { if (k === 'chats' || k === 'status' || k === 'groups') { if (inRoom) { setInRoom(false); setChatKey((n) => n + 1); } setCsec(k); setTab('chat'); } else setTab(k); }} />}
      </View>
    </Shell>
  );
}

function useFamilyStats() {
  const [st, setSt] = useState({ tot: 0, blk: 0, kids: 0, has: false });
  useEffect(() => {
    let offs = []; let dead = false;
    const un = ChatStore.onAuth((u) => {
      offs.forEach((f) => f && f()); offs = [];
      if (!u) { setSt({ tot: 0, blk: 0, kids: 0, has: false }); return; }
      ChatStore.getProfile(u.uid).then((p) => {
        if (dead || !p || p.role !== 'parent') return;
        const agg = {};
        offs.push(ChatStore.listChildren(p.uid, (k) => {
          setSt((o) => ({ ...o, kids: k.length }));
          k.forEach((c) => { offs.push(ChatStore.listenReports(c.uid, (rep) => {
            agg[c.uid] = { tot: rep.reduce((a, r) => a + (r.used || 0), 0), blk: rep.reduce((a, r) => a + (r.blocked || 0), 0), n: rep.length };
            const v = Object.values(agg);
            setSt((o) => ({ ...o, tot: v.reduce((a, x) => a + x.tot, 0), blk: v.reduce((a, x) => a + x.blk, 0), has: v.some((x) => x.n > 0) }));
          })); });
        }, () => {}));
      }).catch(() => {});
    });
    return () => { dead = true; un && un(); offs.forEach((f) => f && f()); };
  }, []);
  return st;
}
function StatCard({ label, value, color }) {
  return (
    <View style={{ flex: 1 }}><Glass>
      <RNText style={{ color: T.sub, fontSize: 12.5 }}>{tr(label)}</RNText>
      <RNText style={{ color: color || T.text, fontSize: 24, fontWeight: '800', marginTop: 4 }}>{value}</RNText>
    </Glass></View>
  );
}
function HomeStats() {
  const f = useFamilyStats();
  const score = f.has ? Math.max(0, 100 - Math.min(100, f.blk * 5)) : 0;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ borderRadius: 26, padding: 20, backgroundImage: T.tint === 'light' ? NAVY : 'linear-gradient(135deg,#4a56d8,#1fb59d)', animationName: 'sgUp', animationDuration: '.5s', animationFillMode: 'both' }}>
        <RNText style={{ color: 'rgba(255,255,255,.8)', fontSize: 13 }}>{tr('Safety score')}</RNText>
        <RNText style={{ color: '#fff', fontSize: 44, fontWeight: '800', letterSpacing: -1 }}>{score}</RNText>
        <RNText style={{ color: 'rgba(255,255,255,.85)', fontSize: 13 }}>{f.has ? 'Based on blocked attempts reported by your children' : 'Starts counting when a child phone reports'}</RNText>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <StatCard label="Screen time" value={fmtHM(f.tot)} />
        <StatCard label="Blocked" value={String(f.blk)} color={T.accent2 || T.ok} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <StatCard label="Children" value={String(f.kids)} />
        <StatCard label="DNS blocks" value="0" />
      </View>
    </View>
  );
}
const inApp = () => typeof window !== 'undefined' && !!window.__SGAPP;
const sgCall = (fn, ...args) => { try { window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ fn, args })); } catch (e) { /* ignore */ } };
function AndroidProtect() {
  const [st, setSt] = useState(window.__SGSTATE || {});
  useEffect(() => { const h = () => setSt({ ...(window.__SGSTATE || {}) }); window.addEventListener('sgstate', h); return () => window.removeEventListener('sgstate', h); }, []);
  const fm = (sec) => Math.floor((sec || 0) / 3600) + 'h ' + Math.floor(((sec || 0) % 3600) / 60) + 'm';
  return (
    <>
      <Text style={s.h1}>Phone protection</Text>
      {!st.native && <Glass><Text style={s.p}>This build has no Android protection part.</Text></Glass>}
      <Glass>
        <Text style={s.h2}>Screen time today: {fm(st.used)}</Text>
        <Text style={s.sub}>Daily limit</Text>
        <View style={s.seg}>
          {[15, 30, 60, 120, 180].map((m) => (
            <Pressable key={m} style={[s.segItem, st.limit === m && s.segOn]} onPress={() => sgCall('setLimitMinutes', m)}>
              <Text style={[s.segText, st.limit === m && { fontWeight: '700' }]}>{m < 60 ? m + 'm' : m / 60 + 'h'}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.sub}>When time is up the phone shows a PIN screen. Only the parent PIN adds time.</Text>
        <View style={{ height: 8 }} />
        <Btn small kind="ghost" title="Reset today's usage" onPress={() => sgCall('resetUsage')} />
      </Glass>
      <Glass>
        <Text style={s.h2}>1. Screen monitor</Text>
        <Text style={s.sub}>Reads on-screen text in all apps and goes back when adult words show up. Harmful pages blocked: {st.blocked || 0}</Text>
        <View style={[s.badge, !st.svc && s.badgeRed, { alignSelf: 'flex-start', marginVertical: 8 }]}><Text style={s.badgeText}>{st.svc ? '● On' : '● Off'}</Text></View>
        {!st.svc && (<>
          <Text style={s.p}>Android 13 and newer hides this switch for apps installed from a file. First tap App info, the three dots, then Allow restricted settings. After that tap Open Accessibility and turn on SafeGuard.</Text>
          <View style={s.row}><Btn small kind="ghost" title="App info" onPress={() => sgCall('openAppInfo')} /><Btn small title="Open Accessibility" onPress={() => sgCall('openAccessibilitySettings')} /></View>
        </>)}
      </Glass>
      <Glass>
        <Text style={s.h2}>2. Stop uninstall</Text>
        <View style={[s.badge, !st.admin && s.badgeRed, { alignSelf: 'flex-start', marginVertical: 8 }]}><Text style={s.badgeText}>{st.admin ? '● On' : '● Off'}</Text></View>
        {!st.admin && <Btn small title="Turn on" onPress={() => sgCall('requestAdmin')} />}
      </Glass>
    </>
  );
}

function SettingsScreen({ theme, onToggleTheme, lang, onToggleLang }) {
  const [p, setP] = useState(null);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [photo, setPhoto] = useState('');
  const [msg, setMsg] = useState('');
  const [op, setOp] = useState('');
  const [np, setNp] = useState('');
  const [pm, setPm] = useState('');
  useEffect(() => ChatStore.onAuth((x) => { if (x) ChatStore.getProfile(x.uid).then((q) => { setP(q); setName((q && q.name) || ''); setBio((q && q.bio) || ''); setPhoto((q && q.photo) || ''); }).catch(() => {}); }), []);
  const pick = async () => {
    try {
      const f = await pickWeb('image/*'); if (!f) return;
      const url = URL.createObjectURL(f);
      const img = await new Promise((res, rej) => { const im = new window.Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
      const k = 160 / Math.min(img.width, img.height);
      const c = document.createElement('canvas'); c.width = 160; c.height = 160;
      c.getContext('2d').drawImage(img, (160 - img.width * k) / 2, (160 - img.height * k) / 2, img.width * k, img.height * k);
      URL.revokeObjectURL(url);
      const d = c.toDataURL('image/jpeg', 0.7);
      setPhoto(d);
      try { await ChatStore.updateProfile(p.uid, { photo: d }); PHOTO_CACHE[p.uid] = d; setMsg('Photo saved.'); }
      catch (e2) { setMsg('Could not save the photo: ' + ((e2 && (e2.code || e2.message)) || 'error')); }
    } catch (e) { setMsg('Could not read the photo.'); }
  };
  const save = async () => {
    setMsg('');
    if (name.trim().length < 2) { setMsg('Enter a name.'); return; }
    if (containsProfanity(name) || containsProfanity(bio)) { setMsg('Not saved: bad language is not allowed here.'); return; }
    try { await ChatStore.updateProfile(p.uid, { name, bio, photo }); setMsg('Saved.'); }
    catch (e) { setMsg('Could not save. The server rules may not allow profile edits yet.'); }
  };
  const savePw = async () => {
    setPm('');
    if (np.length < 6) { setPm('New password must be at least 6 characters.'); return; }
    try { await ChatStore.changePassword(p.username, op, np); setOp(''); setNp(''); setPm('Password changed.'); }
    catch (e) { setPm(/wrong|invalid|credential/i.test(String(e && e.code) + String(e && e.message)) ? 'Current password is wrong.' : 'Could not change the password.'); }
  };
  const row = (label, right, onPress) => (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: T.border2 }}>
      <RNText style={{ color: T.text, fontSize: 16 }}>{tr(label)}</RNText>
      <RNText style={{ color: T.sub, fontSize: 15 }}>{right}</RNText>
    </Pressable>
  );
  return (
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <Text style={s.h1}>Settings</Text>
      {inApp() && <AndroidProtect />}
      <Glass><View style={{ alignItems: 'center', gap: 10 }}>
        <Pressable onPress={pick}>
          {photo ? <Image source={{ uri: photo }} style={{ width: 96, height: 96, borderRadius: 32 }} /> : <Avatar name={name || '?'} size={96} />}
        </Pressable>
        <Btn small kind="ghost" title="Change photo" onPress={pick} />
        {!!msg && /photo/i.test(msg) && <Text style={/saved\./i.test(msg) ? s.sub : s.err}>{msg}</Text>}
        <RNText style={{ color: T.sub, fontSize: 14 }}>{p ? '@' + p.username + ' · ' + p.role : ''}</RNText>
      </View></Glass>
      <Glass><View style={{ gap: 8 }}>
        <Text style={s.h2}>Profile</Text>
        <Field value={name} onChangeText={setName} placeholder="Name" maxLength={40} />
        <Field value={bio} onChangeText={setBio} placeholder="Bio" maxLength={140} />
        {!!msg && <Text style={/saved\./i.test(msg) ? s.sub : s.err}>{msg}</Text>}
        <Btn small title="Save profile" onPress={save} />
      </View></Glass>
      <Glass><View style={{ gap: 8 }}>
        <Text style={s.h2}>Change password</Text>
        <Field value={op} onChangeText={setOp} placeholder="Current password" secureTextEntry />
        <Field value={np} onChangeText={setNp} placeholder="New password" secureTextEntry />
        {!!pm && <Text style={pm === 'Password changed.' ? s.sub : s.err}>{pm}</Text>}
        <Btn small title="Change password" onPress={savePw} />
      </View></Glass>
      <Glass><View>
        {row('Theme', theme === 'dark' ? 'Dark' : 'Light', onToggleTheme)}
        {row('Language', lang === 'ar' ? 'العربية' : 'English', onToggleLang)}
        {row('Profanity protection', 'Always on')}
      </View></Glass>
      <Btn kind="ghost" title="Log out" onPress={() => { if (typeof window === 'undefined' || window.confirm('Log out?')) ChatStore.signOut(); }} />
    </ScrollView>
  );
}
function DnsFeed() {
  return (
    <Glass><View style={{ gap: 6 }}>
      <Text style={s.h2}>Live DNS activity</Text>
      <Text style={s.sub}>No blocked requests yet. This list fills in when the Android app reports DNS blocks. It stays empty on web and iPhone.</Text>
    </View></Glass>
  );
}
function WebDns() {
  const [ok, setOk] = useState(false);
  const [test, setTest] = useState('');
  const copy = async () => { await Clipboard.setStringAsync(DNS_HOST); setOk(true); setTimeout(() => setOk(false), 2000); };
  const run = async () => {
    setTest('Testing…');
    try { await fetch('https://' + 'pornhub.com', { mode: 'no-cors' }); setTest('Not working yet: the test site still loads. Check steps 2 and 3.'); }
    catch (e) { setTest(navigator.onLine ? 'Working: an adult test site was blocked.' : 'No internet, try again when connected.'); }
  };
  return (
    <ScrollView contentContainerStyle={s.page}>
      <View style={{ alignItems: 'center', justifyContent: 'center', height: 190, marginVertical: 4 }}>
        {[0, 1, 2].map((i) => <View key={i} pointerEvents="none" style={{ position: 'absolute', width: 170, height: 170, borderRadius: 85, borderWidth: 2, borderColor: 'rgba(39,211,181,.55)', animationName: 'sgRad', animationDuration: '3s', animationIterationCount: 'infinite', animationDelay: i + 's', animationTimingFunction: 'ease-out' }} />)}
        <LogoMark size={96} />
      </View>
      <Text style={[s.h1, { textAlign: 'center' }]}>Safe DNS</Text>
      <DnsFeed />
      <Glass><View style={{ gap: 8 }}>
        <Text style={s.h2}>iPhone / iPad: one-tap install</Text>
        <Text style={s.sub}>Open this page in Safari on the iPhone, tap the button, then Settings > "Profile Downloaded" > Install. It turns on the family adult-site filter (CleanBrowsing) for every app and browser.</Text>
        <Btn title="Download iPhone profile" onPress={() => { if (typeof window !== 'undefined') window.location.href = '/safeguard-dns.mobileconfig'; }} />
        <Text style={s.sub}>The profile is not signed by Apple, so iOS shows "Not Signed". That is expected. A child with the passcode can still remove it in Settings > General > VPN & Device Management.</Text>
      </View></Glass>
      <Text style={s.h2}>DNS filter</Text>
      <Text style={s.p}>Block adult sites</Text>
      <Text style={s.sub}>Works in every browser and app on the device. About one minute.</Text>
      <Glass style={{ marginTop: 10 }}><View>
        <Text style={s.code} selectable>{DNS_HOST}</Text>
        <Btn title={ok ? 'Copied' : 'Copy address'} onPress={copy} />
      </View></Glass>
      <Glass style={{ marginTop: 10 }}><View>
        <RNText style={s.p}>{'Android: Settings > Network > Private DNS > "Private DNS provider hostname" > paste > Save.'}</RNText>
        <RNText style={s.p}>{'iPhone / iPad: use the free "DNSecure" app or a DNS profile for this hostname (iOS has no simple field for it).'}</RNText>
        <RNText style={s.p}>{'Windows / Mac: network settings > DNS over HTTPS, or use the CleanBrowsing family filter setup page.'}</RNText>
        <RNText style={s.p}>{'Chrome: Settings > Privacy > Security > Use secure DNS > choose CleanBrowsing (Family).'}</RNText>
      </View></Glass>
      <RouterGuide />
      <Text style={[s.sub, { marginTop: 10 }]}>A child can still change this in settings. On the web version only the Android app can enforce it.</Text>
    </ScrollView>
  );
}

const DNS4 = ['185.228.168.168', '185.228.169.168'];
const DNS6 = ['2a0d:2a00:1::', '2a0d:2a00:2::'];
function RouterGuide({ needParent }) {
  const [c, setC] = useState('');
  const copy = (v) => {
    const go = async () => { await Clipboard.setStringAsync(v); setC(v); setTimeout(() => setC(''), 1500); };
    if (needParent) needParent(go); else go();
  };
  const addr = (v) => (
    <Pressable key={v} onPress={() => copy(v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch' }}>
      <Text style={[s.code, { flex: 1, marginVertical: 3 }]} selectable>{v}</Text>
      <Text style={{ color: T.accent, fontSize: 14 }}>{c === v ? 'Copied' : 'Copy'}</Text>
    </Pressable>
  );
  return (
    <Glass>
      <Text style={s.h2}>Filter every device (router)</Text>
      <Text style={s.sub}>Set this once on the Wi-Fi router and every phone, TV, console and laptop on the network is filtered.</Text>
      <Step n={1} title="Open the router page" body="Connect to the home Wi-Fi, open http://192.168.1.1 or http://192.168.0.1 in a browser and log in. The password is often on the router sticker." />
      <Step n={2} title="Find the DNS settings" body="Look under DNS, WAN, Internet or DHCP. Change Automatic to Manual." />
      <Step n={3} title="Enter the IPv4 addresses">{DNS4.map(addr)}</Step>
      <Step n={4} title="Enter the IPv6 addresses" body="If your router has no IPv6 DNS field, turn IPv6 off on the router. Otherwise devices can skip the filter.">{DNS6.map(addr)}</Step>
      <Step n={5} title="Lock it" body="Change the router admin password. If the router can, block other DNS servers (ports 53 and 853) so devices cannot use their own." />
      <Step n={6} title="Restart the router and check" />
      <Text style={[s.sub, { marginTop: 10 }]}>Phones on mobile data are not covered by the router. Keep the Private DNS step on the phone too.</Text>
    </Glass>
  );
}

function pickWeb(accept) {
  return new Promise((resolve) => {
    // iOS Safari needs the input in the page, otherwise the change event can be lost
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept || '*/*';
    i.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;width:1px;height:1px';
    const done = (v) => { try { document.body.removeChild(i); } catch (e) { /* gone */ } resolve(v); };
    i.onchange = () => done(i.files && i.files[0] ? i.files[0] : null);
    i.addEventListener('cancel', () => done(null));
    document.body.appendChild(i);
    i.click();
  });
}
const readB64 = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(file); });
async function shrinkImage(file, maxDim = 900, q = 0.5) {
  const url = URL.createObjectURL(file);
  const img = await new Promise((res, rej) => { const im = new window.Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
  const k = Math.min(1, maxDim / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return c.toDataURL('image/jpeg', q).split(',')[1];
}

// A photo for the AI chat: shrunk until the whole request stays small (about 900 KB of base64).
async function photoForAI(file) {
  let b64 = '';
  for (const [d, q] of [[1024, 0.8], [800, 0.6], [640, 0.45]]) {
    b64 = await shrinkImage(file, d, q);
    if (b64.length <= 900000) break;
  }
  return 'data:image/jpeg;base64,' + b64;
}

const SITE_URL = 'https://safeguard-p9uk.onrender.com/?app=1';
const SG_FNS = ['openAccessibilitySettings', 'openAppInfo', 'setLimitMinutes', 'setExtraKeywords', 'addBonusMinutes', 'resetUsage', 'requestAdmin', 'setBedtime', 'setAppLimits', 'setAllowedWords'];
function NativeWebApp() {
  const WV = require('react-native-webview').WebView;
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [key, setKey] = useState(0);
  const [info, setInfo] = useState({ used: 0, allowed: 3600, limit: 60, svc: false, admin: false, blocked: 0, lock: '' });
  const [pinErr, setPinErr] = useState('');
  useEffect(() => {
    setHasPin(SG.hasPin());
    setReady(true);
    // A phone provisioned as SafeGuard's own opens straight into the child home.
    try { const d = JSON.parse(SG.deviceOwnerInfo() || '{}'); if (d && d.owner && d.childHome) setChildHome(true); } catch (e) { }
  }, []);
  useEffect(() => {
    const read = () => ({ used: SG.getUsedSeconds(), allowed: SG.getAllowedSeconds(), limit: SG.getLimitMinutes(), svc: SG.isServiceEnabled(), admin: SG.isAdminActive(), blocked: SG.getBlockedCount(), lock: SG.getLockReason(), native: SG.available });
    const push = () => { const st = read(); setInfo(st); if (ref.current) ref.current.injectJavaScript('window.__SGSTATE=' + JSON.stringify(st) + ';window.dispatchEvent(new Event("sgstate"));true;'); };
    push(); const id = setInterval(push, 2000); return () => clearInterval(id);
  }, [loaded]);
  useEffect(() => {
    if (!SG.available) return;
    let dead = false;
    (async () => {
      try {
        const N = require('expo-notifications');
        if (Platform.OS === 'android') await N.setNotificationChannelAsync('messages', { name: 'Messages', importance: N.AndroidImportance.HIGH, vibrationPattern: [0, 200, 100, 200] });
        let p = await N.getPermissionsAsync(); if (!p.granted) p = await N.requestPermissionsAsync();
        if (!p.granted) return;
        const t = await N.getDevicePushTokenAsync();
        if (!dead && t && t.data && ref.current) ref.current.injectJavaScript('window.__SGPUSHTOKEN=' + JSON.stringify(String(t.data)) + ';window.dispatchEvent(new Event("sgpush"));true;');
      } catch (e) { /* needs google-services.json in the build */ }
    })();
    return () => { dead = true; };
  }, [loaded]);
  useEffect(() => { if (loaded) return; const t = setTimeout(() => { if (!loaded) setFailed(true); }, 90000); return () => clearTimeout(t); }, [loaded, key]);
  useEffect(() => {
    const BackHandler = require('react-native').BackHandler;
    const h = BackHandler.addEventListener('hardwareBackPress', () => { if (ref.current) { ref.current.injectJavaScript('history.back();true;'); return true; } return false; });
    return () => h.remove();
  }, []);
  if (!ready) return <View style={{ flex: 1, backgroundColor: '#F5F8FD' }} />;
  const locked = !!info.lock || (info.limit > 0 && info.used >= info.allowed && SG.available);
  const bed = info.lock === 'bedtime';
  if (!hasPin && SG.available) { LANG = 'en'; T = PAL.light; s = STYLES.light; return <Shell><SetupPin onSet={(p) => { SG.setPin(p); setHasPin(true); }} /></Shell>; }
  if (locked) {
    LANG = 'en'; T = PAL.light; s = STYLES.light;
    return <Shell><PinPad title={bed ? 'Bedtime' : 'Time is up'} subtitle={bed ? 'The phone rests during bedtime. A parent PIN gives 30 more minutes.' : 'The daily limit is used up. A parent PIN gives 15 more minutes.'} error={pinErr} extra={<AskMore minutes={bed ? 30 : 15} />}
      onDone={(p) => { if (SG.checkPin(p)) { if (bed) SG.addBedtimePass(30); else SG.addBonusMinutes(15); setPinErr(''); } else setPinErr('Wrong PIN'); }} /></Shell>;
  }
  const pre = 'window.__SGAPP=true;window.__SGSTATE=' + JSON.stringify({ native: SG.available }) + ';true;';
  return (
    <View style={{ flex: 1, backgroundColor: '#F5F8FD' }}>
      <RNStatusBar barStyle="dark-content" backgroundColor="#F5F8FD" />
      <SafeAreaView style={{ flex: 1 }}>
        <WV key={key} ref={ref} source={{ uri: SITE_URL }} style={{ flex: 1, backgroundColor: '#F5F8FD' }}
          injectedJavaScriptBeforeContentLoaded={pre}
          javaScriptEnabled domStorageEnabled originWhitelist={['*']} setSupportMultipleWindows={false} allowsBackForwardNavigationGestures
          onLoadEnd={() => { setLoaded(true); setFailed(false); }}
          onError={() => setFailed(true)} onHttpError={() => setFailed(true)}
          onMessage={(e) => { try { const m = JSON.parse(e.nativeEvent.data); if (m && SG_FNS.includes(m.fn)) SG[m.fn](...(m.args || [])); } catch (err) { /* ignore */ } }} />
      </SafeAreaView>
      {!loaded && (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#F5F8FD', alignItems: 'center', justifyContent: 'center' }}>
          <Image source={require('./assets/icon.png')} style={{ width: 120, height: 120, borderRadius: 34 }} />
          <RNText style={{ color: '#14213d', fontSize: 28, fontWeight: '800', marginTop: 18 }}>SafeGuard OS</RNText>
          <RNText style={{ color: '#6b778c', fontSize: 15, marginTop: 6 }}>{failed ? 'No connection, or the server is waking up.' : 'Starting up, this can take up to a minute the first time.'}</RNText>
          {failed && <Pressable onPress={() => { setFailed(false); setKey((k) => k + 1); }} style={{ marginTop: 18, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 16, backgroundColor: '#26385f' }}><RNText style={{ color: '#fff', fontWeight: '700' }}>Try again</RNText></Pressable>}
        </View>
      )}
    </View>
  );
}

function NativeApp() {
  const [ready, setReady] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [tab, setTab] = useState('home');
  const [parentUntil, setParentUntil] = useState(0);
  const [csec, setCsec] = useState('chats');
  const [askPin, setAskPin] = useState(null); // callback to run after the PIN is right
  const [pinErr, setPinErr] = useState('');
  const [info, setInfo] = useState({ used: 0, allowed: 3600, limit: 60, svc: false, admin: false, blocked: 0, lock: '' });
  const [now, setNow] = useState(Date.now());
  const [changing, setChanging] = useState(false);
  const [inRoom, setInRoom] = useState(false);
  const [childHome, setChildHome] = useState(false);
  const [childTab, setChildTab] = useState(null);
  const [theme, setTheme] = useState(WEB ? 'light' : 'dark');
  const [lang, setLang] = useState('en');
  LANG = lang;
  T = PAL[theme]; s = STYLES[theme];
  useEffect(() => { AsyncStorage.getItem('lang').then((v) => { if (v === 'ar' || v === 'en') setLang(v); }); }, []);
  const toggleLang = () => { const n = lang === 'ar' ? 'en' : 'ar'; setLang(n); AsyncStorage.setItem('lang', n); };
  useEffect(() => { AsyncStorage.getItem(TK).then((v) => { if (v === 'light' || v === 'dark') setTheme(v); }); }, []);
  const toggleTheme = () => { const n = theme === 'dark' ? 'light' : 'dark'; setTheme(n); AsyncStorage.setItem(TK, n); };

  useEffect(() => { setHasPin(SG.hasPin()); setReady(true); }, []);
  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now());
      setInfo({
        used: SG.getUsedSeconds(), allowed: SG.getAllowedSeconds(), limit: SG.getLimitMinutes(),
        svc: SG.isServiceEnabled(), admin: SG.isAdminActive(), blocked: SG.getBlockedCount(), lock: SG.getLockReason(),
      });
    }, 1500);
    return () => clearInterval(id);
  }, []);

  const parent = PREVIEW || now < parentUntil;
  // run an action only in parent mode, otherwise ask for the PIN first
  const needParent = useCallback((fn) => {
    if (PREVIEW || Date.now() < parentUntil) fn();
    else { setPinErr(''); setAskPin(() => fn); }
  }, [parentUntil]);

  if (!ready) return <View style={s.root} />;
  if (!hasPin && !PREVIEW) return <Shell><SetupPin onSet={(p) => { SG.setPin(p); setHasPin(true); setParentUntil(Date.now() + PARENT_MINUTES * 60000); }} /></Shell>;

  if (changing) return <Shell><SetupPin onSet={(p) => { SG.setPin(p); setChanging(false); Alert.alert(tr('PIN changed')); }} /></Shell>;
  const limitSec = info.allowed;
  const locked = !!info.lock || (info.limit > 0 && info.used >= limitSec);
  if (locked) {
    const bed = info.lock === 'bedtime';
    return (
      <Shell>
        <PinPad title={bed ? 'Bedtime' : 'Time is up'} subtitle={bed ? 'The phone rests during bedtime. A parent PIN gives 30 more minutes.' : 'The daily limit is used up. A parent PIN gives 15 more minutes.'} error={pinErr} extra={<AskMore minutes={bed ? 30 : 15} />}
          onDone={(p) => { if (SG.checkPin(p)) { if (bed) SG.addBedtimePass(30); else SG.addBonusMinutes(15); setPinErr(''); } else setPinErr('Wrong PIN'); }} />
      </Shell>
    );
  }
  if (askPin) {
    return (
      <Shell>
        <PinPad title="Parent PIN" subtitle="Enter the PIN to change settings." error={pinErr}
          onCancel={() => setAskPin(null)}
          onDone={(p) => {
            if (SG.checkPin(p)) { const fn = askPin; setParentUntil(Date.now() + PARENT_MINUTES * 60000); setAskPin(null); setPinErr(''); setTimeout(fn, 50); }
            else setPinErr('Wrong PIN');
          }} />
      </Shell>
    );
  }

  return (
    <Shell theme={theme} onToggleTheme={toggleTheme} lang={lang} onToggleLang={toggleLang} hideTools={inRoom && tab === 'chat'}>
      <View style={{ flex: 1 }}>
        {tab === 'home' && <Home info={info} parent={parent} needParent={needParent} onLock={() => setParentUntil(0)} top={<HomeCards onGo={setTab} />} />}
        {tab === 'chat' && <Chat needParent={needParent} onRoom={setInRoom} sec={csec} onHome={() => setTab('home')} />}
        {tab === 'family' && <Family onGo={setTab} />}
        {tab === 'dns' && <DNS needParent={needParent} parent={parent} />}
        {tab === 'protect' && <Protect info={info} parent={parent} needParent={needParent} onChangePin={() => setChanging(true)} />}
      </View>
      {!(inRoom && tab === 'chat') && (tab === 'chat'
        ? <CrystalNav key="c" tabs={[['chats', 'chat', 'Chats'], ['status', 'status', 'Status'], ['groups', 'groups', 'Groups']]} tab={csec} onTab={setCsec} />
        : <CrystalNav key="o" tabs={[['home', 'home', 'Home'], ['chat', 'chat', 'Chat'], ['family', 'groups', 'Family'], ['dns', 'globe', 'DNS'], ['protect', 'shield', 'Protect']]} tab={tab} onTab={setTab} />)}
    </Shell>
  );
}

function OfflineBar() {
  const [off, setOff] = useState(WEB && typeof navigator !== 'undefined' ? !navigator.onLine : false);
  useEffect(() => {
    if (!WEB || typeof window === 'undefined') return;
    const on = () => setOff(false); const of = () => setOff(true);
    window.addEventListener('online', on); window.addEventListener('offline', of);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', of); };
  }, []);
  if (!off) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 999, backgroundColor: '#B3261E', paddingVertical: 6, alignItems: 'center' }}>
      <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>No internet connection</Text>
    </View>
  );
}

function Shell({ children, theme, onToggleTheme, lang, onToggleLang, hideTools }) {
  const tb = { position: 'absolute', top: TOOL_TOP, width: 36, height: 36, borderRadius: 18, backgroundColor: T.fill, alignItems: 'center', justifyContent: 'center' };
  return (
    <View style={s.root}>
      <StatusBar style={T.status} />
      <OfflineBar />
      <SafeAreaView style={{ flex: 1 }}>{children}</SafeAreaView>
      {!hideTools && onToggleLang && (
        <Pressable onPress={onToggleLang} style={[tb, { right: 60 }]}>
          <RNText style={{ fontSize: 13, fontWeight: '700', color: T.accent }}>{lang === 'ar' ? 'EN' : 'ع'}</RNText>
        </Pressable>
      )}
      {!hideTools && onToggleTheme && (
        <Pressable onPress={onToggleTheme} style={[tb, { right: 16 }]}>
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={19} color={T.accent} />
        </Pressable>
      )}
    </View>
  );
}

function CrystalNav({ tabs, tab, onTab, badges }) {
  const [W, setW] = useState(0);
  const idx = Math.max(0, tabs.findIndex((x) => x[0] === tab));
  const tw = W / tabs.length;
  const x = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!tw) return;
    Animated.spring(x, { toValue: WEB ? idx * tw + 4 : idx * tw + tw / 2 - 32, useNativeDriver: true, friction: 8, tension: 90 }).start();
    pop.setValue(0.7); Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  }, [idx, tw]);
  return (
    <View style={s.nav} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {tw > 0 && <Animated.View pointerEvents="none" style={WEB ? { position: 'absolute', top: 6, left: 0, width: tw - 8, height: 52, borderRadius: 22, backgroundColor: T.tint === 'light' ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: T.tint === 'light' ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.22)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)', boxShadow: T.tint === 'light' ? '0 6px 18px -8px rgba(27,43,74,.45), inset 0 1px 0 rgba(255,255,255,.9)' : '0 6px 18px -8px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.18)', transform: [{ translateX: x }, { scaleX: pop }] } : { position: 'absolute', top: 8, width: 64, height: 32, borderRadius: 16, backgroundColor: T.navOn, transform: [{ translateX: x }, { scaleX: pop }] }} />}
      {tabs.map(([k, i, l]) => (
        <Pressable key={k} style={s.navBtn} onPress={() => onTab(k)}>
          <View><Icon name={i} size={24} color={tab === k ? T.text : T.sub} />{!!(badges && badges[k]) && <View style={{ position: 'absolute', top: -6, right: -10, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#E5365A', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><RNText style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{badges[k] > 9 ? '9+' : badges[k]}</RNText></View>}</View>
          <Text style={[s.navLabel, tab === k && { color: T.text, fontWeight: '700' }]}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}
function Fab({ onPress, icon = 'plus' }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(a, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }).start(); }, []);
  return (
    <Animated.View style={{ position: 'absolute', right: 18, bottom: 84, transform: [{ scale: a }] }}>
      <Pressable onPress={onPress} style={({ pressed }) => ({ width: WEB ? 58 : 56, height: WEB ? 58 : 56, borderRadius: 20, backgroundColor: T.fab, ...(WEB ? { animationName: 'sgFloat', animationDuration: '3.2s', animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out', backgroundImage: GR(), boxShadow: '0 14px 34px rgba(108,123,255,.5)' } : null), alignItems: 'center', justifyContent: 'center', elevation: 6, transform: [{ scale: pressed ? 0.9 : 1 }] })}>
        <Icon name={icon} size={26} color="#fff" sw={2.4} />
      </Pressable>
    </Animated.View>
  );
}

function SetupPin({ onSet }) {
  const [first, setFirst] = useState(null);
  const [err, setErr] = useState('');
  return (
    <PinPad title={first ? 'Repeat the PIN' : 'Create parent PIN'} subtitle={first ? 'Enter the same 4 digits again.' : 'Choose 4 digits. Only the parent should know it.'} error={err}
      onDone={(p) => {
        if (!first) { setFirst(p); setErr(''); }
        else if (p === first) onSet(p);
        else { setErr('PINs did not match, start again'); setFirst(null); }
      }} />
  );
}

// Warm, child-facing palette. The parent side keeps the app palette on purpose, so the two
// sides feel deliberately different: one is made for a kid, the other for a grown-up.
const KIDPAL = {
  light: { bg: '#FFF7F0', card: '#FFFFFF', card2: '#FFEFE3', text: '#3A2A2A', sub: '#8A7370', accent: '#FF7A59', accent2: '#F5B301', ring: '#F2E2D6', border: 'rgba(58,42,42,.08)' },
  dark: { bg: '#1B1426', card: '#2A2036', card2: '#332742', text: '#FFF4EC', sub: '#C9B9C6', accent: '#FF8A5B', accent2: '#FFC24B', ring: '#3A2E4A', border: 'rgba(255,244,236,.10)' },
};
const kidStyles = (K) => ({
  h2: { fontSize: 22, fontWeight: '800', color: K.text },
  p: { fontSize: 16, color: K.text },
  sub: { fontSize: 14, lineHeight: 21, color: K.sub },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
let KID_T = null;
function KidBtn({ title, onPress, kind, muted }) {
  const K = KID_T || KIDPAL.light;
  const ghost = kind === 'ghost';
  const outline = kind === 'outline';
  const [btSc, btIn, btOut] = useTap(0.96);
  return (
    <APress onPress={onPress} onPressIn={btIn} onPressOut={btOut} style={[{ minHeight: 50, paddingHorizontal: 20, borderRadius: 18, alignItems: 'center', justifyContent: 'center', transform: [{ scale: btSc }], backgroundColor: muted ? K.card2 : (ghost ? K.card : (outline ? K.card : K.accent)), borderWidth: outline ? 2 : (muted ? 1 : 0), borderColor: outline ? K.accent : K.border }]}>
      <RNText style={{ color: muted ? K.sub : (ghost ? K.text : (outline ? K.accent : '#fff')), fontSize: muted ? 14 : 15.5, fontWeight: '800' }}>{title}</RNText>
    </APress>
  );
}

// The child shell: SafeGuard draws the whole phone, because lock task hides the stock one.
// Status strip, home with a dock, app drawer, store, settings, its own shade and its own
// back / home / recents bar. Nothing here can reach Android settings.
const KIDC = ['#5E5CE6', '#FF6B5B', '#30B27A', '#BF5AF2', '#FF9F0A', '#32ADE6', '#FF375F', '#27D3B5'];
// The app catalogue: the apps a child asks for, with their Arabic names, a drawn icon
// and a group, so the store and the drawer look like one system instead of a package list.
const CATALOG = [
  { pkg: 'com.zhiliaoapp.musically', en: 'TikTok', ar: 'تيك توك', cat: 'social', kind: 'play', note: 'locked' },
  { pkg: 'com.google.android.youtube', en: 'YouTube', ar: 'يوتيوب', cat: 'video', kind: 'play' },
  { pkg: 'com.google.android.apps.youtube.kids', en: 'YouTube Kids', ar: 'يوتيوب كيدز', cat: 'video', kind: 'play', short: 'YT Kids' },
  { pkg: 'com.instagram.android', en: 'Instagram', ar: 'إنستجرام', cat: 'social', kind: 'camera' },
  { pkg: 'com.snapchat.android', en: 'Snapchat', ar: 'سناب شات', cat: 'social', kind: 'camera' },
  { pkg: 'com.facebook.katana', en: 'Facebook', ar: 'فيسبوك', cat: 'social', kind: 'groups' },
  { pkg: 'org.telegram.messenger', en: 'Telegram', ar: 'تليجرام', cat: 'chat', kind: 'chats' },
  { pkg: 'com.whatsapp', en: 'WhatsApp', ar: 'واتساب', cat: 'chat', kind: 'chats' },
  { pkg: 'com.discord', en: 'Discord', ar: 'ديسكورد', cat: 'chat', kind: 'chats' },
  { pkg: 'com.roblox.client', en: 'Roblox', ar: 'روبلوكس', cat: 'games', kind: 'teddy' },
  { pkg: 'com.mojang.minecraftpe', en: 'Minecraft', ar: 'ماين كرافت', cat: 'games', kind: 'teddy' },
  { pkg: 'com.tencent.ig', en: 'PUBG', ar: 'ببجي', cat: 'games', kind: 'play' },
  { pkg: 'com.dts.freefireth', en: 'Free Fire', ar: 'فري فاير', cat: 'games', kind: 'play' },
  { pkg: 'com.miHoYo.GenshinImpact', en: 'Genshin', ar: 'جينشين', cat: 'games', kind: 'stars' },
  { pkg: 'com.netflix.mediaclient', en: 'Netflix', ar: 'نتفليكس', cat: 'video', kind: 'play' },
  { pkg: 'com.spotify.music', en: 'Spotify', ar: 'سبوتيفاي', cat: 'music', kind: 'note' },
  { pkg: 'com.android.chrome', en: 'Chrome', ar: 'كروم', cat: 'learn', kind: 'globe' },
  { pkg: 'org.khanacademy.android', en: 'Khan Academy', ar: 'خان أكاديمي', cat: 'learn', kind: 'owl', short: 'Khan' },
  { pkg: 'com.duolingo', en: 'Duolingo', ar: 'دولينجو', cat: 'learn', kind: 'owl' },
  { pkg: 'com.prodigygame.prodigy', en: 'Prodigy', ar: 'بروديجي', cat: 'learn', kind: 'owl' },
  { pkg: 'com.android.calculator2', en: 'Calculator', ar: 'آلة حاسبة', cat: 'other' },
  { pkg: 'com.google.android.apps.photos', en: 'Photos', ar: 'صور', cat: 'other' },
  { pkg: 'com.supercell.clashofclans', en: 'Clash of Clans', ar: 'كلاش أوف كلانس', cat: 'games', short: 'Clash' },
];
const CAT_ORDER = ['learn', 'games', 'video', 'music', 'chat', 'social'];
const CAT_LABEL = { learn: ['Learning', 'تعليم'], games: ['Games', 'ألعاب'], video: ['Video', 'فيديو'], music: ['Music', 'موسيقى'], chat: ['Chat', 'شات'], social: ['Social', 'تواصل'] };
const catFor = (pkg) => CATALOG.find((c) => c.pkg === pkg) || null;
const catName = (c, a, lang) => (c ? (lang === 'ar' ? c.ar : c.en) : (a && (a.label || a.name)) || (a && a.pkg) || '');
const catKind = (c, a) => (c && c.kind) || kidKind(a && a.label, a && a.pkg);
const catShort = (c, a, lang) => (c && c.short && lang !== 'ar' ? c.short : catName(c, a, lang));
const SKIP_PKGS = ['com.android.settings', 'com.android.systemui', 'com.android.vending', 'com.google.android.gms', 'com.google.android.gsf', 'com.android.packageinstaller', 'com.google.android.packageinstaller'];

// ---------- Drawn child icons ----------
// Every app the shell renders gets a little character instead of a letter: a teddy, a bear
// phone, a monster for games, a bag for the store. Pure vector, so it stays sharp at any size.
const KIDKIND = [
  [/whatsapp|chat|message|messenger|telegram|signal|sms/i, 'teddy'],
  [/phone|dialer|call|contacts/i, 'phone'],
  [/game|clash|minecraft|roblox|pubg|among|toca|subway|brawl|candy|puzzle|sonic|mario/i, 'monster'],
  [/store|shop|market|amazon|noon/i, 'bag'],
  [/settings|gear|tool/i, 'gear'],
  [/youtube|video|netflix|tv|player|shahid/i, 'play'],
  [/music|spotify|sound|audio|podcast|anghami/i, 'note'],
  [/camera|photo|gallery|snap|insta/i, 'camera'],
  [/chrome|browser|internet|firefox|safari|opera/i, 'globe'],
  [/book|duolingo|learn|school|khan|read|story/i, 'owl'],
];
const kidKind = (label, pkg) => {
  const t = String(label || '') + ' ' + String(pkg || '');
  for (let i = 0; i < KIDKIND.length; i++) if (KIDKIND[i][0].test(t)) return KIDKIND[i][1];
  return 'teddy';
};
const KF = '#FFF6EE';   // cream body
const KD = '#3A2A2A';   // face ink
const KM = '#FFE3D2';   // muzzle / belly
const KY = '#F5B301';   // amber accent
const KE = (cx, cy, r) => <Circle cx={cx} cy={cy} r={r} fill={KD} />;
const SMILE = (d) => <Path d={d} stroke={KD} strokeWidth={2} strokeLinecap="round" fill="none" />;
const CHEEK = (cx, cy) => <Circle cx={cx} cy={cy} r={2.6} fill="#FF9C8A" opacity={0.45} />;

// ---------- Drawn child wallpapers ----------
const KIDWALLS = ['stars', 'clouds', 'teddy', 'balloons', 'night'];
function KidWall({ kind = 'stars', dark }) {
  const k = kind === 'night' || dark ? (kind === 'stars' || kind === 'night' ? 'night' : kind) : kind;
  const id = 'g' + k;
  const stops = k === 'night' ? ['#150F1F', '#2A1E3E', '#3E2C58']
    : k === 'clouds' ? ['#FFF3E3', '#DCEDFF', '#BBDCFF']
      : k === 'teddy' ? ['#FFF3E3', '#FFDCBE', '#FFC29A']
        : k === 'balloons' ? ['#FFF3E3', '#FFD9E6', '#FFC2D6']
          : ['#FFF3E3', '#FFDCC2', '#FFC49E'];
  const star = k === 'night' ? '#FFF6EE' : '#F5B301';
  const SP = [[40, 120, 8], [96, 62, 5], [332, 92, 6.5], [296, 176, 4.5], [24, 470, 5], [352, 520, 6.5], [62, 604, 5], [250, 660, 4.5], [140, 500, 4], [200, 560, 5], [178, 700, 4], [74, 736, 3.5]];
  return (
    <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', top: 0, left: 0 }}>
      <Defs>
        <SvgGradient id={id} x1="0" y1="0" x2="0.3" y2="1">
          <Stop offset="0" stopColor={stops[0]} /><Stop offset="0.55" stopColor={stops[1]} /><Stop offset="1" stopColor={stops[2]} />
        </SvgGradient>
      </Defs>
      <Rect x={0} y={0} width={390} height={844} fill={'url(#' + id + ')'} />
      {(k === 'stars' || k === 'night') && (
        <G>
          {SP.map((p, i) => (
            <Path key={i} d={'M' + p[0] + ' ' + (p[1] - p[2]) + ' l' + (p[2] * 0.34) + ' ' + (p[2] * 0.66) + ' l' + (p[2] * 0.66) + ' ' + (p[2] * 0.34) + ' l-' + (p[2] * 0.66) + ' ' + (p[2] * 0.34) + ' l-' + (p[2] * 0.34) + ' ' + (p[2] * 0.66) + ' l-' + (p[2] * 0.34) + ' -' + (p[2] * 0.66) + ' l-' + (p[2] * 0.66) + ' -' + (p[2] * 0.34) + ' l' + (p[2] * 0.66) + ' -' + (p[2] * 0.34) + ' z'} fill={star} opacity={0.6} />
          ))}
          <Circle cx={318} cy={118} r={34} fill={k === 'night' ? '#FFF6EE' : '#FFB86B'} opacity={k === 'night' ? 0.95 : 0.55} />
          <Circle cx={306} cy={108} r={29} fill={stops[0]} opacity={k === 'night' ? 1 : 0.9} />
        </G>
      )}
      {k === 'clouds' && (
        <G fill="#FFFFFF" opacity={0.85}>
          {[[70, 170, 44], [120, 160, 34], [40, 300, 30], [300, 240, 40], [340, 250, 30], [210, 420, 26], [90, 520, 34], [320, 560, 30]].map((c, i) => <Circle key={i} cx={c[0]} cy={c[1]} r={c[2]} />)}
          <Ellipse cx={95} cy={185} rx={70} ry={28} /><Ellipse cx={320} cy={255} rx={64} ry={24} />
        </G>
      )}
      {k === 'teddy' && (
        <G>
          <Path d="M0 700 q100 -70 200 -10 q110 66 190 -6 V844 H0 Z" fill="#FFD9BE" opacity={0.9} />
          <G opacity={0.9}>
            <Circle cx={300} cy={690} r={54} fill="#FFF6EE" /><Circle cx={272} cy={648} r={20} fill="#FFF6EE" /><Circle cx={328} cy={648} r={20} fill="#FFF6EE" />
            <Circle cx={300} cy={700} r={26} fill="#FFE3D2" />
            <Circle cx={288} cy={682} r={4.5} fill="#3A2A2A" /><Circle cx={312} cy={682} r={4.5} fill="#3A2A2A" />
            <Circle cx={300} cy={698} r={5} fill="#3A2A2A" />
            <Path d="M292 708 q8 7 16 0" stroke="#3A2A2A" strokeWidth={3} fill="none" strokeLinecap="round" />
          </G>
        </G>
      )}
      {k === 'balloons' && (
        <G>
          {[[80, 180, '#FF7A59'], [130, 120, '#F5B301'], [310, 160, '#FF9C8A'], [260, 90, '#5E5CE6'], [200, 240, '#30B27A']].map((b, i) => (
            <G key={i}>
              <Ellipse cx={b[0]} cy={b[1]} rx={26} ry={32} fill={b[2]} opacity={0.85} />
              <Path d={'M' + b[0] + ' ' + (b[1] + 32) + ' q6 26 -4 48'} stroke={b[2]} strokeWidth={1.6} fill="none" opacity={0.5} />
            </G>
          ))}
        </G>
      )}
    </Svg>
  );
}

// ---------- Control centre ----------
const CCI = {
  wifi: 'M3.5 9.2a15 15 0 0 1 17 0M6.8 12.8a10 10 0 0 1 10.4 0M10.2 16.4a4.6 4.6 0 0 1 3.6 0',
  bt: 'M8.5 7.5l7 9-3.5 3V4.5l3.5 3-7 9',
  plane: 'M2.5 13.2l19-6.2-5.4 6.4 1 6.6-3.8-3-3.8 3 1-6.6z',
  torch: 'M9.5 3h5v3.6l-1.7 2.6v11.2h-1.6V9.2L9.5 6.6z',
  timer: 'M12 7.5v5l3 2M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16M9.5 2.5h5',
  calc: 'M6 3h12v18H6zM9 7h6',
  cam: 'M3.5 8.5h3l1.6-2h7.8l1.6 2h3v11h-17zM12 13.5a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8',
  scan: 'M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M8.5 12h7',
  mirror: 'M3.5 5.5h11v9h-11zM9.5 18.5h11v-9h-2',
  power: 'M12 4v8M7.8 6.6a7.5 7.5 0 1 0 8.4 0',
  plus: 'M12 5v14M5 12h14',
  moon: 'M20 14.5A8.2 8.2 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z',
  sun: 'M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4',
  vol: 'M4 9.5h3.5L12 5.5v13L7.5 14.5H4zM15.5 9a4.4 4.4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11',
  cell: 'M4 17v-3M9 17v-6M14 17v-9M19 17V6',
  lock: 'M6.5 10.5h11v10h-11zM8.8 10.5V7.6a3.2 3.2 0 0 1 6.4 0v2.9',
  battery: 'M3 8.5h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2M21.5 11v2M5 10.5h8v3H5z',
  record: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7',
};
function CcIcon({ name, size = 22, color }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
      <Path d={CCI[name]} />
    </Svg>
  );
}
// A glass panel: real blur on the phone, a translucent tint on the web, thin bright edge.
function KGlass({ style, children, intensity = 42, tint = 'light', radius = 28, fill = 'rgba(255,255,255,.22)' }) {
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden', borderWidth: 1, borderColor: tint === 'dark' ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.5)' }, style]}>
      {!WEB && <BlurView intensity={intensity} tint={tint} style={StyleSheet.absoluteFill} />}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: tint === 'dark' ? 'rgba(26,18,14,.30)' : fill }, WEB ? { backdropFilter: 'blur(22px)', WebkitBackdropFilter: 'blur(22px)' } : null]} />
      {children}
    </View>
  );
}
function CcTile({ icon, on, onPress, dim, size = 54 }) {
  const [ccSc, ccIn, ccOut] = useTap(0.94);
  return (
    <APress onPress={onPress} onPressIn={ccIn} onPressOut={ccOut} style={[{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', transform: [{ scale: ccSc }], backgroundColor: on ? '#FFF6EE' : 'rgba(255,246,238,.16)', borderWidth: 1, borderColor: 'rgba(255,246,238,.22)' }]}>
      <CcIcon name={icon} size={Math.round(size * 0.44)} color={on ? '#B4482C' : (dim ? 'rgba(58,42,42,.55)' : '#3A2A2A')} />
    </APress>
  );
}
function ControlCentre({ onClose, sys, brightness, setBrightness, volume, setVolume, torch, setTorch, onPanel, onLock, shell, hidden, tip }) {
  const hid = hidden || [];
  const show = (k) => hid.indexOf(k) === -1;
  const ink = '#3A2A2A';
  const glass = 'rgba(255,255,255,.66)';
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,244,236,.44)' }}>
      {!WEB && <BlurView intensity={52} tint="light" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />}
      {WEB ? <View style={[StyleSheet.absoluteFill, { backdropFilter: 'blur(34px)', WebkitBackdropFilter: 'blur(34px)' }]} /> : null}
      <Pressable onPress={onClose} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable onPress={onLock} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,246,238,.16)', alignItems: 'center', justifyContent: 'center' }}>
            <CcIcon name="power" size={20} color={ink} />
          </Pressable>
          <Pressable onPress={onClose} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,246,238,.16)', alignItems: 'center', justifyContent: 'center' }}>
            <CcIcon name="plus" size={20} color={ink} />
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 12 }}>
          <RNText style={{ color: ink, fontSize: 14, fontWeight: '700' }}>{String(sys.battery == null ? 78 : sys.battery) + '%'}</RNText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <RNText style={{ color: ink, fontSize: 13, fontWeight: '600' }}>{(sys.net === 'wifi' ? 'Wi-Fi' : sys.net === 'off' ? 'Offline' : '5G') + ' SafeGuard'}</RNText>
            <CcIcon name="cell" size={16} color={ink} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1, borderRadius: 26, padding: 10, backgroundColor: glass, borderWidth: 1, borderColor: 'rgba(255,255,255,.42)' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <CcTile icon="wifi" on onPress={() => onPanel('wifi')} />
              <CcTile icon="plane" dim onPress={() => onPanel('airplane')} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
              <View style={{ gap: 10 }}>
                <CcTile icon="bt" dim size={40} onPress={() => onPanel('bluetooth')} />
                <CcTile icon="cell" on size={40} onPress={() => onPanel('data')} />
              </View>
              <Pressable onPress={() => onPanel('wifi')} style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: '#FF7A59', alignItems: 'center', justifyContent: 'center' }}>
                <CcIcon name="wifi" size={34} color="#fff" />
              </Pressable>
            </View>
          </View>
          <View style={{ flex: 1, borderRadius: 26, padding: 10, backgroundColor: glass, borderWidth: 1, borderColor: 'rgba(255,255,255,.42)' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <CcTile icon="vol" on onPress={() => onPanel('wifi')} />
              <CcTile icon="moon" dim onPress={() => onPanel('focus')} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginTop: 18 }}>
              <CcIcon name="back" size={20} color={ink} />
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,246,238,.22)', alignItems: 'center', justifyContent: 'center' }}>
                <RNText style={{ color: ink, fontSize: 14 }}>{'\u25B6'}</RNText>
              </View>
              <CcIcon name="next" size={20} color={ink} />
            </View>
            <RNText style={{ color: 'rgba(58,42,42,.62)', fontSize: 11.5, textAlign: 'center', marginTop: 8 }}>Media</RNText>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
          <View style={{ flex: 1, gap: 10 }}>
            <Pressable onPress={() => onPanel('wifi')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 22, paddingHorizontal: 14, minHeight: 56, backgroundColor: glass, borderWidth: 1, borderColor: 'rgba(255,255,255,.42)' }}>
              <RNText style={{ color: ink, fontSize: 14, fontWeight: '600' }}>Wi-Fi</RNText>
              <CcIcon name="wifi" size={20} color={ink} />
            </Pressable>
            <Pressable onPress={() => onPanel('focus')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 22, paddingHorizontal: 14, minHeight: 56, backgroundColor: glass, borderWidth: 1, borderColor: 'rgba(255,255,255,.42)' }}>
              <RNText style={{ color: ink, fontSize: 14, fontWeight: '600' }}>Focus</RNText>
              <CcIcon name="moon" size={20} color={ink} />
            </Pressable>
          </View>
          {[['sun', brightness, setBrightness, 'Brightness'], ['vol', volume, setVolume, 'Volume']].map(([ic, val, set, lbl]) => (
            <View key={lbl} style={{ width: 62, height: 122, borderRadius: 31, overflow: 'hidden', backgroundColor: glass, borderWidth: 1, borderColor: 'rgba(255,255,255,.42)' }}>
              <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: Math.max(34, Math.round(122 * val)), backgroundColor: '#FF7A59' }} />
              <Pressable onPress={() => set(Math.min(1, Math.round((val + 0.25) * 100) / 100))} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 10 }}>
                <CcIcon name={ic} size={22} color="#fff" />
              </Pressable>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 14, justifyContent: 'space-between' }}>
          {show('torch') && <CcTile icon="torch" on={torch} dim={!!shell && shell.torch === false} onPress={() => setTorch(!torch)} size={62} />}
          {show('timer') && <CcTile icon="timer" dim onPress={() => onPanel('clock')} size={62} />}
          {show('calc') && <CcTile icon="calc" dim onPress={() => onPanel('calc')} size={62} />}
          {show('camera') && <CcTile icon="cam" dim onPress={() => onPanel('camera')} size={62} />}
          {show('scan') && <CcTile icon="scan" dim onPress={() => onPanel('scan')} size={62} />}
          {show('mirror') && <CcTile icon="mirror" dim onPress={() => onPanel('cast')} size={62} />}
          {show('battery') && <CcTile icon="battery" dim onPress={() => onPanel('battery')} size={62} />}
          {show('record') && <CcTile icon="record" dim onPress={() => onPanel('record')} size={62} />}
          {show('qr') && <CcTile icon="scan" dim onPress={() => onPanel('qr')} size={62} />}
          {show('lock') && <CcTile icon="lock" on onPress={onLock} size={62} />}
        </View>
        {!!tip && <RNText style={{ color: '#8A4A2C', fontSize: 12.5, marginTop: 12, textAlign: 'center' }}>{tip}</RNText>}
        <RNText style={{ color: 'rgba(58,42,42,.66)', fontSize: 11.5, marginTop: 14, textAlign: 'center' }}>
          {tr('Wi-Fi, Bluetooth and Airplane open the Android panel. Brightness, volume, flashlight and lock work here.')}
        </RNText>
        <View style={{ alignItems: 'center', marginTop: 14 }}>
          <Pressable onPress={onClose} style={{ width: 120, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,246,238,.5)' }} />
        </View>
      </ScrollView>
    </View>
  );
}

function KidFace({ kind, size = 54 }) {
  const k = kind || 'teddy';
  const v = 48;
  let body = null;
  if (k === 'teddy') {
    body = (<G>
      <Circle cx={12} cy={13} r={6.5} fill={KF} /><Circle cx={36} cy={13} r={6.5} fill={KF} />
      <Circle cx={12} cy={13} r={3.2} fill={KY} opacity={0.55} /><Circle cx={36} cy={13} r={3.2} fill={KY} opacity={0.55} />
      <Circle cx={24} cy={26} r={15} fill={KF} />
      <Circle cx={24} cy={31} r={7.5} fill={KM} />
      {KE(18.5, 23, 2.1)}{KE(29.5, 23, 2.1)}
      <Ellipse cx={24} cy={28.5} rx={2.6} ry={2} fill={KD} />
      {SMILE('M20 32.5 q4 3.4 8 0')}
      {CHEEK(14, 28)}{CHEEK(34, 28)}
    </G>);
  } else if (k === 'phone') {
    body = (<G>
      <Rect x={13} y={8} width={22} height={32} rx={7} fill={KF} />
      <Rect x={16.5} y={12} width={15} height={17} rx={3.5} fill={KM} />
      {KE(21, 19, 2)}{KE(27, 19, 2)}
      {SMILE('M21 24 q3 2.6 6 0')}
      <Rect x={20} y={33} width={8} height={3} rx={1.5} fill={KD} opacity={0.55} />
      <Path d="M35 12 q4 2 3 7" stroke={KF} strokeWidth={3} strokeLinecap="round" fill="none" />
    </G>);
  } else if (k === 'monster') {
    body = (<G>
      <Path d="M14 16 L18 22 L10 22 Z" fill={KF} /><Path d="M34 16 L38 22 L30 22 Z" fill={KF} />
      <Circle cx={24} cy={27} r={13.5} fill={KF} />
      <Circle cx={24} cy={25} r={5.4} fill={KM} />
      {KE(24, 25, 2.4)}
      {SMILE('M17 32 q7 5 14 0')}
      <Path d="M22 34.6 l1.6 2.6 1.6 -2.6 z" fill={KF} />
      {CHEEK(13, 30)}{CHEEK(35, 30)}
    </G>);
  } else if (k === 'bag') {
    body = (<G>
      <Path d="M19 17 v-2.5 a5 5 0 0 1 10 0 V17" stroke={KF} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Rect x={12} y={17} width={24} height={22} rx={6} fill={KF} />
      {KE(19.5, 25, 2)}{KE(28.5, 25, 2)}
      {SMILE('M19.5 30 q4.5 3.6 9 0')}
      {CHEEK(15, 29)}{CHEEK(33, 29)}
    </G>);
  } else if (k === 'gear') {
    body = (<G>
      {[[24, 6], [24, 42], [6, 24], [42, 24], [11, 11], [37, 37], [11, 37], [37, 11]].map((c, i) => <Circle key={i} cx={c[0]} cy={c[1]} r={4.6} fill={KF} />)}
      <Circle cx={24} cy={24} r={13} fill={KF} />
      {KE(20, 22, 2)}{KE(28, 22, 2)}
      {SMILE('M20 28 q4 3 8 0')}
    </G>);
  } else if (k === 'play') {
    body = (<G>
      <Circle cx={24} cy={24} r={14} fill={KF} />
      <Path d="M21 17.5 L31 24 L21 30.5 Z" fill={KY} />
      {CHEEK(16, 28)}{CHEEK(32, 28)}
    </G>);
  } else if (k === 'note') {
    body = (<G>
      <Rect x={22} y={12} width={4.5} height={20} rx={2} fill={KF} />
      <Path d="M26.5 13 q9 2 8.5 10" stroke={KF} strokeWidth={4.5} strokeLinecap="round" fill="none" />
      <Circle cx={18} cy={32} r={6.5} fill={KF} />
      {KE(16.5, 31, 1.9)}
      {SMILE('M15 34.5 q3 2.4 6 0')}
    </G>);
  } else if (k === 'camera') {
    body = (<G>
      <Rect x={18} y={10} width={12} height={7} rx={3} fill={KF} />
      <Rect x={9} y={15} width={30} height={23} rx={7} fill={KF} />
      <Circle cx={24} cy={26.5} r={7} fill={KM} />
      <Circle cx={24} cy={26.5} r={3.2} fill={KD} />
      <Circle cx={24} cy={24.6} r={1} fill="#fff" opacity={0.9} />
      {CHEEK(14, 32)}{CHEEK(34, 32)}
    </G>);
  } else if (k === 'globe') {
    body = (<G>
      <Circle cx={24} cy={24} r={14} fill={KF} />
      <Path d="M10.5 24 h27" stroke={KD} strokeWidth={1.6} opacity={0.28} />
      <Path d="M24 10 q9 14 0 28 q-9 -14 0 -28" stroke={KD} strokeWidth={1.6} opacity={0.28} fill="none" />
      {KE(19.5, 20, 2)}{KE(28.5, 20, 2)}
      {SMILE('M19.5 26 q4.5 3.4 9 0')}
    </G>);
  } else if (k === 'owl') {
    body = (<G>
      <Path d="M15 12 l2 6 -6 -1 z" fill={KF} /><Path d="M33 12 l-2 6 6 -1 z" fill={KF} />
      <Circle cx={24} cy={26} r={13.5} fill={KF} />
      <Circle cx={18.5} cy={23} r={5.6} fill={KM} /><Circle cx={29.5} cy={23} r={5.6} fill={KM} />
      {KE(18.5, 23, 2.3)}{KE(29.5, 23, 2.3)}
      <Path d="M24 27 l2.6 3.4 -5.2 0 z" fill={KY} />
      {CHEEK(13, 31)}{CHEEK(35, 31)}
    </G>);
  }
  return (
    <Svg width={Math.round(size * 0.66)} height={Math.round(size * 0.66)} viewBox={`0 0 ${v} ${v}`}>{body}</Svg>
  );
}

function KidTile({ app, color, onPress, size = 54, name, sub }) {
  const K = KID_T || KIDPAL.light;
  const [tlSc, tlIn, tlOut] = useTap(0.96);
  const known = !!catFor(app.pkg);
  const bg = known ? color : '#CFC3BA';
  const label = name || app.label || app.name || app.pkg;
  return (
    <APress onPress={onPress} onPressIn={tlIn} onPressOut={tlOut} style={{ alignItems: 'center', paddingVertical: 8, transform: [{ scale: tlSc }] }}>
      <View style={{ width: size, height: size, borderRadius: Math.round(size / 3.1), backgroundColor: bg, alignItems: 'center', justifyContent: 'center', shadowColor: '#7A4A32', shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3 }}>
        <AppMark pkg={app.pkg} label={label} size={Math.round(size * 0.66)} />
      </View>
      <RNText numberOfLines={1} style={{ color: K.text, fontSize: 10.5, marginTop: 6, maxWidth: size + 24, textAlign: 'center' }}>{label}</RNText>
      {sub ? <RNText numberOfLines={1} style={{ color: K.sub, fontSize: 9.5, marginTop: 1, maxWidth: size + 24, textAlign: 'center' }}>{sub}</RNText> : null}
    </APress>
  );
}


// One drawn mark per app in the catalogue, so a child can tell them apart by shape alone.
// Everything is drawn here: no real logos, and nothing that turns into an empty tile.
function AppMark({ pkg, size = 32, label }) {
  const C = '#FFF6EE';
  const D = '#3A2A2A';
  const sw = 3;
  const line = { stroke: C, strokeWidth: sw, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  let body = null;
  switch (pkg) {
    case 'com.zhiliaoapp.musically': // TikTok: a note with a flag
      body = (<G><Path d="M29 10 v19 a7 7 0 1 1 -7 -7" {...line} /><Path d="M29 10 c1 4 4 6.5 8 6.5" {...line} /></G>);
      break;
    case 'com.google.android.youtube': // play in a rounded screen
      body = (<G><Rect x={8} y={14} width={32} height={21} rx={7} {...line} /><Path d="M21 19.5 l10 5.5 -10 5.5 z" fill={C} /></G>);
      break;
    case 'com.google.android.apps.youtube.kids': // the same screen, with a face
      body = (<G><Rect x={8} y={13} width={32} height={22} rx={8} {...line} /><Path d="M21 19 l9 5 -9 5 z" fill={C} /><Circle cx={33} cy={18.5} r={1.8} fill={C} /></G>);
      break;
    case 'com.instagram.android': // a camera: body, top bump, lens ring, flash
      body = (<G><Rect x={9} y={14} width={30} height={24} rx={7} {...line} /><Path d="M18 14 l2.5 -4 h7 l2.5 4" {...line} /><Circle cx={24} cy={26} r={7} {...line} /><Circle cx={24} cy={26} r={2.4} fill={C} /><Circle cx={34} cy={19} r={1.6} fill={C} /></G>);
      break;
    case 'com.snapchat.android': // ghost
      body = (<Path d="M24 10 c-6 0 -9 4.5 -9 10 v5 c0 2 -2 3 -4 4 3 1.5 5 2 5 4 2 1 4 1 6 0 2 1 4 1 6 0 0 -2 2 -2.5 5 -4 -2 -1 -4 -2 -4 -4 v-5 c0 -5.5 -3 -10 -9 -10 z" {...line} />);
      break;
    case 'com.facebook.katana': // f
      body = (<Path d="M29 11 h-4 a5 5 0 0 0 -5 5 v5 h-4 v6 h4 v11 h6 v-11 h4.5 l1 -6 h-5.5 v-4 a1.6 1.6 0 0 1 1.6 -1.6 h4 z" fill={C} />);
      break;
    case 'org.telegram.messenger': // paper plane
      body = (<G><Path d="M10 24 l28 -11 -7 27 -8 -7 -5 5 -1 -8 z" fill={C} /><Path d="M15 23 l14 -5" stroke={D} strokeWidth={1.6} /></G>);
      break;
    case 'com.whatsapp': // speech bubble with a handset
      body = (<G><Path d="M24 10 a14 14 0 1 1 -10 24 l-4 4 1 -6 a14 14 0 0 1 13 -22 z" {...line} /><Path d="M19 19 q1 8 10 9" {...line} /></G>);
      break;
    case 'com.discord': // the two-eyed blob
      body = (<G><Path d="M14 17 q10 -4 20 0 q3 8 -1 15 q-5 2 -8 -1 h-2 q-3 3 -8 1 q-4 -7 -1 -15 z" {...line} /><Circle cx={20} cy={24} r={2.2} fill={C} /><Circle cx={28} cy={24} r={2.2} fill={C} /></G>);
      break;
    case 'com.roblox.client': // the tilted block
      body = (<G><Path d="M24 8 l16 16 -16 16 -16 -16 z" {...line} /><Rect x={19.5} y={19.5} width={9} height={9} fill={C} /></G>);
      break;
    case 'com.mojang.minecraftpe': // isometric cube
      body = (<G><Path d="M24 8 l13 7 -13 7 -13 -7 z" fill={C} /><Path d="M11 17 v14 l13 7 v-14 z" fill={C} opacity={0.78} /><Path d="M37 17 v14 l-13 7 v-14 z" fill={C} opacity={0.52} /></G>);
      break;
    case 'com.tencent.ig': // crosshair
      body = (<G><Circle cx={24} cy={24} r={11} {...line} /><Path d="M24 7 v7 M24 34 v7 M7 24 h7 M34 24 h7" {...line} /><Circle cx={24} cy={24} r={2.4} fill={C} /></G>);
      break;
    case 'com.dts.freefireth': // flame
      body = (<Path d="M24 8 c6 8 10 11 10 18 a10 10 0 0 1 -20 0 c0 -4 2 -6 4 -8 0 4 2 5 3 5 0 -6 1 -9 3 -15 z" fill={C} />);
      break;
    case 'com.miHoYo.GenshinImpact': // sparkle
      body = (<Path d="M24 8 l4 12 12 4 -12 4 -4 12 -4 -12 -12 -4 12 -4 z" fill={C} />);
      break;
    case 'com.netflix.mediaclient': // the N
      body = (<G><Path d="M16 10 v28 M32 10 v28 M16 10 l16 28" stroke={C} strokeWidth={4} fill="none" strokeLinecap="round" /></G>);
      break;
    case 'com.spotify.music': // note with waves
      body = (<G><Circle cx={24} cy={24} r={14} {...line} /><Path d="M17 19 q8 -3 14 1 M18 25 q7 -2 12 1 M19 31 q5 -1.5 9 0.6" stroke={C} strokeWidth={2.4} fill="none" strokeLinecap="round" /></G>);
      break;
    case 'com.android.chrome': // a globe: two meridians and the equator
      body = (<G><Circle cx={24} cy={24} r={14} {...line} /><Ellipse cx={24} cy={24} rx={6} ry={14} {...line} /><Path d="M10 24 h28 M12.5 17 h23 M12.5 31 h23" stroke={C} strokeWidth={2.4} fill="none" strokeLinecap="round" /></G>);
      break;
    case 'com.android.calculator2': // a calculator: screen, keys, wide zero
      body = (<G><Rect x={12} y={8} width={24} height={32} rx={5} {...line} /><Rect x={16} y={12} width={16} height={6} rx={2} fill={C} /><Circle cx={18} cy={24} r={1.7} fill={C} /><Circle cx={24} cy={24} r={1.7} fill={C} /><Circle cx={30} cy={24} r={1.7} fill={C} /><Circle cx={18} cy={30} r={1.7} fill={C} /><Circle cx={24} cy={30} r={1.7} fill={C} /><Circle cx={30} cy={30} r={1.7} fill={C} /><Path d="M17 35.5 h14" stroke={C} strokeWidth={3} strokeLinecap="round" /></G>);
      break;
    case 'com.google.android.apps.photos': // a photo: sun over hills
      body = (<G><Rect x={9} y={11} width={30} height={26} rx={6} {...line} /><Circle cx={18} cy={19} r={3} fill={C} /><Path d="M11 33 l9 -9 6 6 4 -4 7 7" {...line} /></G>);
      break;
    case 'com.supercell.clashofclans': // a shield with a bar
      body = (<G><Path d="M24 8 l13 5 v10 c0 9 -7 14 -13 17 -6 -3 -13 -8 -13 -17 v-10 z" {...line} /><Path d="M16 22 h16 M16 27 h16" stroke={C} strokeWidth={2.6} strokeLinecap="round" /></G>);
      break;
    case 'org.khanacademy.android': // graduation cap
      body = (<G><Path d="M9 20 l15 -7 15 7 -15 7 z" fill={C} /><Path d="M16 24 v6 c0 3 16 3 16 0 v-6" {...line} /><Path d="M36 21 v8" {...line} /></G>);
      break;
    case 'com.duolingo': // owl
      body = (<G><Circle cx={24} cy={24} r={13} {...line} /><Circle cx={19} cy={21} r={4} {...line} /><Circle cx={29} cy={21} r={4} {...line} /><Path d="M20 31 q4 3 8 0" {...line} /></G>);
      break;
    case 'com.prodigygame.prodigy': // wizard hat with a star
      body = (<G><Path d="M24 9 l11 25 h-22 z" fill={C} /><Path d="M11 34 h26" stroke={C} strokeWidth={3} strokeLinecap="round" /><Circle cx={35} cy={14} r={2.2} fill={C} /></G>);
      break;
    default: // no mark yet: the initial letter, which never reads as a drawn icon
      body = (<SvgText x={24} y={31} fontSize={20} fontWeight="bold" fill={C} textAnchor="middle">{String(label || '?').trim().charAt(0).toUpperCase()}</SvgText>);
  }
  return (<Svg width={size} height={size} viewBox="0 0 48 48">{body}</Svg>);
}

// The time-left ring fills from zero when the screen appears, not full then jumping.
function KidRing({ pct, K, size = 64 }) {
  const [v, setV] = useState(0);
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    a.setValue(0);
    const id = a.addListener(({ value }) => setV(value));
    Animated.timing(a, { toValue: Math.min(1, Math.max(0, pct || 0)), duration: MOT(820), easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => a.removeListener(id);
  }, [pct]);
  const C = 2 * Math.PI * 28;
  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Circle cx={32} cy={32} r={28} stroke={K.ring} strokeWidth={7} fill="none" />
      <Circle cx={32} cy={32} r={28} stroke={K.accent} strokeWidth={7} fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - v)} />
    </Svg>
  );
}
function DockItem({ icon, label, K, onPress }) {
  const [sc, onIn, onOut] = useTap(0.92);
  return (
    <APress onPress={onPress} onPressIn={onIn} onPressOut={onOut} style={{ alignItems: 'center', gap: 4, minWidth: 62, transform: [{ scale: sc }] }}>
      <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: K.accent, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={22} color="#fff" /></View>
      <RNText style={{ color: K.sub, fontSize: 11, fontWeight: '700' }}>{label}</RNText>
    </APress>
  );
}
function KidSwitch({ on, K }) {
  return (
    <View style={{ width: 48, height: 29, borderRadius: 15, backgroundColor: on ? K.accent : K.card2, borderWidth: on ? 0 : 1, borderColor: K.border, justifyContent: 'center', alignItems: on ? 'flex-end' : 'flex-start', paddingHorizontal: 3 }}>
      <View style={{ width: 23, height: 23, borderRadius: 12, backgroundColor: on ? '#fff' : K.sub }} />
    </View>
  );
}
function NavItem({ icon, K, onPress, flip }) {
  const [sc, onIn, onOut] = useTap(0.9);
  return (
    <APress onPress={onPress} onPressIn={onIn} onPressOut={onOut} style={{ flex: 1, alignItems: 'center', paddingVertical: 9, transform: [{ scale: sc }] }}>
      <View style={{ transform: [{ scaleX: flip ? -1 : 1 }] }}><Icon name={icon} size={23} color={K.text} /></View>
    </APress>
  );
}
function ChildHome({ info, uid, needParent, lang, onLang, theme, onTheme, onOpen, onExit, start, feed }) {
  const K = theme === 'dark' ? KIDPAL.dark : KIDPAL.light;
  const KIDST = kidStyles(K);
  const L = (en, ar) => (lang === 'ar' ? ar : en);
  // The shell carries its own language; the global translator follows the parent app's, so
  // give the child side its own so every label follows the shell language.
  const tr = (x) => {
    if (lang !== 'ar' || typeof x !== 'string') return x;
    const t = x.trim();
    const v = AR[t];
    return v ? x.replace(t, v) : x;
  };
  KID_T = K;
  const ARD = '٠١٢٣٤٥٦٧٨٩';
  const arNum = (n) => String(n).replace(/[0-9]/g, (d) => ARD[+d]);
  // Time reads in the language of the screen: 80m in English, ١ س ٢٠ د in Arabic.
  const kidDur = (sec) => {
    const mins = Math.max(0, Math.round((sec || 0) / 60));
    if (lang !== 'ar') return mins + 'm';
    return arNum(mins) + ' دقيقة';
  };
  // Minutes left today for one app: the parent's per-app limit minus what the phone counted.
  // null means no limit was set, so nothing is shown.
  const leftFor = (pkg) => {
    const lim = (ctl && ctl.appLimits && ctl.appLimits[pkg]) || 0;
    if (!lim) return null;
    const used = (appUse && appUse[pkg]) || 0;
    return Math.max(0, lim * 60 - used);
  };
  const [apps, setApps] = useState([]);
  const [st, setSt] = useState({});
  const [sys, setSys] = useState({});
  const [notes, setNotes] = useState([]);
  const [gone, setGone] = useState([]);
  const [screen, setScreen] = useState(['drawer', 'store', 'settings', 'phone', 'recents'].indexOf(start) > -1 ? start : 'home');
  const [shade, setShade] = useState(start === 'shade');
  const [cc, setCc] = useState(false);
  const [bright, setBright] = useState(0.65);
  const [vol, setVol] = useState(0.5);
  const [torch, setTorch] = useState(false);
  const [shell, setShell] = useState({});
  const [hid, setHid] = useState([]);
  const [tip, setTip] = useState('');
  const [storeMsg, setStoreMsg] = useState(null);
  const [ctl, setCtl] = useState({});
  const [appUse, setAppUse] = useState({});
  const answered = useRef({});
  const [wall, setWall] = useState('stars');
  const [recent, setRecent] = useState([]);
  const [calls, setCalls] = useState({});
  const [now, setNow] = useState(Date.now());
  const taps = useRef([]);
  // Screen changes slide in: forward from the right, back from the left. Transform and opacity only.
  const [ctSc, ctIn, ctOut] = useTap(0.94);
  const [clSc, clIn, clOut] = useTap(0.94);
  const [hdSc, hdIn, hdOut] = useTap(0.94);
  const shadeY = useRef(new Animated.Value(-WIN_H * 0.92)).current;
  const shadeP = useRef(new Animated.Value(0)).current;
  const noteIn = useRef(new Animated.Value(0)).current;
  const ccY = useRef(new Animated.Value(-WIN_H * 0.75)).current;
  const shadeStart = useRef(0);
  const slideX = useRef(new Animated.Value(0)).current;
  const slideO = useRef(new Animated.Value(1)).current;
  const prevScreen = useRef('home');

  useEffect(() => {
    if (feed) { setApps(feed.apps || []); return; }
    try {
      const list = JSON.parse(SG.getLaunchableApps() || '[]').filter((a) => a && a.pkg && a.pkg !== 'com.safeguard.app' && SKIP_PKGS.indexOf(a.pkg) < 0);
      list.sort((a, b) => String(a.label || '').localeCompare(String(b.label || ''), 'ar'));
      setApps(list);
    } catch (e) { setApps([]); }
    AsyncStorage.getItem('sg_recent').then((v) => { try { setRecent(v ? JSON.parse(v) : []); } catch (e) { } }).catch(() => { });
    try { SG.setImmersive(true); SG.sweepStore(); SG.startCallGuard(); } catch (e) { }
  }, []);

  useEffect(() => {
    if (feed) { setSt(feed.st || {}); setCtl(feed.ctl || {}); setAppUse(feed.usage || {}); setWall('stars'); return undefined; }
    const read = () => {
      try { setSt(JSON.parse(SG.deviceOwnerInfo() || '{}')); } catch (e) { }
      try { setSys(JSON.parse(SG.statusInfo() || '{}')); } catch (e) { }
      try { setShell(JSON.parse(SG.shellInfo() || '{}')); } catch (e) { }
      try { setWall(SG.getWallpaper() || 'stars'); } catch (e) { }
      try { setHid(String(SG.getHiddenTiles() || '').split(',').filter(Boolean)); } catch (e) { }
      try { setNotes(JSON.parse(SG.getNotifications() || '[]')); } catch (e) { }
      try { setCalls(JSON.parse(SG.callsInfo() || '{}')); } catch (e) { }
      try { setAppUse(JSON.parse(SG.getAppUsageJson() || '{}')); } catch (e) { }
      setNow(Date.now());
    };
    read();
    const id = setInterval(read, 5000);
    return () => clearInterval(id);
  }, []);

  // A request the child sent comes back here: the parent answers in controls/{childUid}, and an
  // approval is applied to this phone's approved list so the store row turns into Install.
  useEffect(() => {
    if (!uid) return undefined;
    const stop = ChatStore.listenControls(uid, (c) => {
      setCtl(c || {});
      const ans = (c && c.askAnswers) || {};
      Object.keys(ans).forEach((id) => {
        if (answered.current[id]) return;
        answered.current[id] = true;
        const a = ans[id] || {};
        if (a.answer === 'yes' && a.kind === 'time') {
          try { SG.addBonusMinutes(a.minutes || 15); } catch (e) { }
        }
        if (a.answer === 'yes' && a.pkg) {
          let cur = [];
          try { cur = JSON.parse(SG.deviceOwnerInfo() || '{}').approved || []; } catch (e) { cur = []; }
          if (!cur.some((x) => x && x.pkg === a.pkg)) {
            try { SG.setApprovedApps(JSON.stringify(cur.concat([{ pkg: a.pkg, name: a.name || a.pkg }]))); } catch (e) { }
          }
        }
        setStoreMsg({ pkg: a.pkg || '', kind: a.answer === 'yes' ? 'yes' : 'no' });
        ChatStore.clearAsk(uid, id).catch(() => { });
      });
    });
    return stop;
  }, [uid]);

  // Back never leaves SafeGuard: it closes the shade, then goes home, then does nothing.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (cc) { closeCc(); return true; }
      if (shade) { closeShade(); return true; }
      if (screen !== 'home') { setScreen('home'); return true; }
      return true;
    });
    return () => { try { sub.remove(); } catch (e) { } };
  }, [screen, shade]);

  useEffect(() => {
    const from = prevScreen.current;
    prevScreen.current = screen;
    if (from === screen) return;
    const dir = screen === 'home' ? -1 : 1;
    slideX.setValue(dir * WIN_W * 0.62);
    slideO.setValue(0.55);
    Animated.parallel([
      Animated.timing(slideX, { toValue: 0, duration: MOT(280), easing: EASE_OUT, useNativeDriver: !WEB }),
      Animated.timing(slideO, { toValue: 1, duration: MOT(240), easing: EASE_OUT, useNativeDriver: !WEB }),
    ]).start();
  }, [screen]);

  const openShade = () => {
    shadeY.setValue(-WIN_H * 0.92); shadeP.setValue(0); noteIn.setValue(0);
    setShade(true);
    Animated.parallel([
      Animated.spring(shadeY, { toValue: 0, useNativeDriver: !WEB, speed: 16, bounciness: 5 }),
      Animated.timing(shadeP, { toValue: 1, duration: MOT(260), easing: EASE_OUT, useNativeDriver: !WEB }),
      Animated.timing(noteIn, { toValue: 1, duration: MOT(460), easing: EASE_OUT, useNativeDriver: !WEB }),
    ]).start();
  };
  const closeShade = () => {
    Animated.parallel([
      Animated.timing(shadeY, { toValue: -WIN_H * 0.92, duration: MOT(230), easing: EASE_OUT, useNativeDriver: !WEB }),
      Animated.timing(shadeP, { toValue: 0, duration: MOT(200), easing: EASE_OUT, useNativeDriver: !WEB }),
    ]).start(() => setShade(false));
  };
  const openCc = () => {
    ccY.setValue(-WIN_H * 0.75);
    setCc(true);
    Animated.spring(ccY, { toValue: 0, useNativeDriver: !WEB, speed: 15, bounciness: 5 }).start();
  };
  const closeCc = () => {
    Animated.timing(ccY, { toValue: -WIN_H * 0.75, duration: MOT(210), easing: EASE_OUT, useNativeDriver: !WEB }).start(() => { setCc(false); setTip(''); });
  };
  const shadePan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (e, g) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderGrant: () => { shadeY.stopAnimation((v) => { shadeStart.current = v; }); },
    onPanResponderMove: (e, g) => {
      const y = Math.min(0, Math.max(-WIN_H * 0.92, shadeStart.current + g.dy));
      shadeY.setValue(y);
      shadeP.setValue(Math.max(0, 1 + y / (WIN_H * 0.92)));
    },
    onPanResponderRelease: (e, g) => {
      if (g.dy > 120 || g.vy > 1.1) { closeShade(); return; }
      Animated.spring(shadeY, { toValue: 0, useNativeDriver: !WEB, speed: 16, bounciness: 6 }).start();
      Animated.timing(shadeP, { toValue: 1, duration: MOT(180), easing: EASE_OUT, useNativeDriver: !WEB }).start();
    },
  })).current;

  const openApp = (pkg) => {
    setRecent((cur) => {
      const n = [pkg].concat(cur.filter((x) => x !== pkg)).slice(0, 8);
      AsyncStorage.setItem('sg_recent', JSON.stringify(n)).catch(() => { });
      return n;
    });
    SG.launchApp(pkg);
  };
  const tapBrand = () => {
    const t = Date.now();
    taps.current = taps.current.filter((x) => t - x < 4000).concat([t]);
    if (taps.current.length >= 5) { taps.current = []; onExit(); }
  };

  const d = new Date(now);
  const hhmm2 = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const left = Math.max(0, (info.allowed || 0) - (info.used || 0));
  const pct = Math.min(1, (info.used || 0) / Math.max(1, info.allowed || 1));
  const approved = st.approved || [];
  const installed = (st.installed && st.installed.length ? st.installed : apps.map((a) => a.pkg)) || [];
  const storeItems = approved.filter((a) => a && a.pkg && installed.indexOf(a.pkg) < 0);
  // The store is the whole catalogue, with each app in its real state, not only the allowed ones.
  const blockedList = (st.blocked || []).concat(ctl.blockedApps || []).filter((x, i, arr) => arr.indexOf(x) === i);
  const approvedList = approved.map((a) => (a && a.pkg) || '').concat((ctl.approvedApps || []).map((a) => (a && a.pkg) || ''));
  const storeState = (pkg) => {
    if (blockedList.indexOf(pkg) > -1) return 'blocked';
    if (installed.indexOf(pkg) > -1) return 'installed';
    if (approvedList.indexOf(pkg) > -1) return 'install';
    return 'ask';
  };
  // Package names are long and ugly. Show them without the com. and cut on a dot so a
  // name never breaks in the middle of a word.
  const shortPkg = (p) => {
    const x = String(p || '').replace(/^com\./, '');
    if (x.length <= 24) return x;
    const parts = x.split('.');
    let out = parts[parts.length - 1];
    for (let i = parts.length - 2; i >= 0; i--) {
      const next = parts[i] + '.' + out;
      if (next.length > 23) break;
      out = next;
    }
    return '…' + out;
  };
  const storeRowsFor = (cat) => {
    const base = CATALOG.filter((c) => c.cat === cat).map((c) => ({ pkg: c.pkg, name: c.en, c }));
    if (cat !== 'other') return base;
    return base.concat(approved.filter((a) => a && a.pkg && !catFor(a.pkg)).map((a) => ({ pkg: a.pkg, name: a.name || a.pkg, c: null })));
  };
  // Asking a parent is a real request now, not a line of text: it lands on the parent's screen.
  const askFor = (pkg) => {
    const c = CATALOG.filter((x) => x.pkg === pkg)[0];
    const name = (c && c.en) || pkg;
    if (!uid) { setStoreMsg({ pkg, kind: 'failed' }); return; }
    setStoreMsg({ pkg, kind: 'sending' });
    ChatStore.askParent(uid, { id: 'a' + Date.now() + Math.random().toString(36).slice(2, 6), kind: 'app', pkg, name })
      .then(() => setStoreMsg({ pkg, kind: 'sent' }))
      .catch(() => setStoreMsg({ pkg, kind: 'failed' }));
  };
  const askInstall = (pkg) => {
    if (!SG.available) { setStoreMsg({ pkg, kind: 'phoneonly' }); return; }
    needParent(() => {
      let ok = false;
      try { ok = !!SG.installWindow(pkg, 5); } catch (e) { ok = false; }
      setStoreMsg({ pkg, kind: ok ? 'opened' : 'cannot' });
    });
  };
  const live = notes.filter((n, i) => gone.indexOf((n.pkg || '') + '|' + (n.at || 0) + '|' + i) < 0);
  const contacts = calls.contacts || [];
  const emergency = calls.emergency || ['112', '122', '123'];
  const askDial = (n, label) => {
    Alert.alert(label || n, tr('Call this number now?'), [
      { text: tr('Cancel'), style: 'cancel' },
      { text: tr('Call'), onPress: () => SG.callNumber(n) },
    ]);
  };
  const dock = [
    ['chat', tr('Chat'), () => onOpen('chat')],
    ['gear', tr('Phone'), () => setScreen('phone')],
    ['home', tr('Apps'), () => setScreen('drawer')],
    ['globe', tr('Store'), () => setScreen('store')],
  ];

  const rtl = lang === 'ar';
  const header = (title, back) => (
    <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 8 }}>
      {back ? <Pressable onPress={() => setScreen('home')} style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: K.card, alignItems: 'center', justifyContent: 'center' }}><View style={{ transform: [{ scaleX: rtl ? -1 : 1 }] }}><Icon name="back" size={20} color={K.text} /></View></Pressable> : null}
      <Text style={KIDST.h2}>{title}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: K.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: SAFE_TOP + 6, paddingHorizontal: 16, paddingBottom: 4 }}>
        <RNText style={{ color: K.text, fontSize: 12.5, fontWeight: '700' }}>{hhmm2}</RNText>
        <View style={{ flex: 1 }} />
        <RNText style={{ color: K.sub, fontSize: 11.5, fontWeight: '600' }}>{sys.net === 'wifi' ? 'WiFi' : sys.net === 'mobile' ? '4G' : tr('Offline')}</RNText>
        <RNText style={{ color: K.sub, fontSize: 11.5, fontWeight: '600' }}>{sys.battery >= 0 ? sys.battery + '%' : ''}{sys.charging ? ' +' : ''}</RNText>
        <Pressable onPress={() => setScreen('settings')} style={{ minHeight: 30, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="gear" size={15} color={K.sub} />
        </Pressable>
        <Pressable onPress={openShade} style={{ flexDirection: 'row', alignItems: 'center', gap: 3, minHeight: 30, paddingHorizontal: 8, borderRadius: 10, backgroundColor: live.length ? K.card : 'transparent' }}>
          <Icon name="up" size={14} color={live.length ? K.accent : K.sub} />
          {live.length ? <RNText style={{ color: K.accent, fontSize: 10.5, fontWeight: '800' }}>{live.length}</RNText> : null}
        </Pressable>
      </View>

      <Animated.View style={{ flex: 1, backgroundColor: K.bg, overflow: 'hidden', transform: [{ translateX: slideX }], opacity: slideO }}>
        {screen === 'home' ? <View pointerEvents="none" style={StyleSheet.absoluteFill}><KidWall kind={wall} dark={theme === 'dark'} /></View> : null}
        {screen === 'home' && (
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 18 }}>
            <View style={{ alignItems: 'center', marginBottom: 10 }}>
              <Text style={{ color: K.text, fontSize: 44, fontWeight: '800' }}>{hhmm2}</Text>
              <Text style={{ color: K.sub, fontSize: 13.5, marginTop: 2 }}>{d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: K.card, borderRadius: 20, padding: 14, marginBottom: 12 }}>
              <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
                <KidRing pct={pct} K={K} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: K.text, fontSize: 17, fontWeight: '700' }}>{fmtMin(left)}</Text>
                <Text style={{ color: K.sub, fontSize: 12.5, marginTop: 2 }}>{tr('left today')}</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {apps.slice(0, 8).map((a, i) => (
                <View key={a.pkg} style={{ width: '25%' }}><KidTile app={a} color={KIDC[i % KIDC.length]} name={catShort(catFor(a.pkg), a, lang)} sub={leftFor(a.pkg) === null ? '' : kidDur(leftFor(a.pkg))} onPress={() => openApp(a.pkg)} /></View>
              ))}
            </View>
            <View style={{ height: 10 }} />
            <Pressable onPress={tapBrand} style={{ alignItems: 'center', paddingVertical: 8 }}>
              <RNText style={{ color: K.sub, fontSize: 11.5, fontWeight: '700', letterSpacing: 0.6 }}>SafeGuard OS</RNText>
            </Pressable>
          </ScrollView>
        )}

        {screen === 'drawer' && (<>
          {header(tr('Apps'), true)}
          <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 18 }}>
            <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', flexWrap: 'wrap' }}>
              {apps.map((a, i) => (
                <View key={a.pkg} style={{ width: '25%' }}><KidTile app={a} color={KIDC[i % KIDC.length]} name={catShort(catFor(a.pkg), a, lang)} sub={leftFor(a.pkg) === null ? '' : kidDur(leftFor(a.pkg))} onPress={() => openApp(a.pkg)} /></View>
              ))}
            </View>
            {apps.length === 0 ? <Text style={[KIDST.sub, { padding: 12 }]}>{tr('No other apps on this phone.')}</Text> : null}
          </ScrollView>
        </>)}

        {screen === 'store' && (<>
          {header(L('Store', 'المتجر'), true)}
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 18 }}>
            <Text style={KIDST.sub}>{L('Everything here is chosen by your parent. Installing needs their PIN.', 'كل حاجة هنا ولي أمرك هو اللي مختارها. التثبيت محتاج رمزه.')}</Text>
            <View style={{ height: 6 }} />
            {CAT_ORDER.concat(['other']).map((cat) => {
              const rows = storeRowsFor(cat);
              if (!rows.length) return null;
              return (
                <View key={cat}>
                  <Text style={[KIDST.p, { fontWeight: '800', marginTop: 14, marginBottom: 8 }]}>{cat === 'other' ? L('More apps', 'تطبيقات تانية') : (lang === 'ar' ? CAT_LABEL[cat][1] : CAT_LABEL[cat][0])}</Text>
                  {rows.map((a) => {
                    const c = a.c || catFor(a.pkg);
                    const state = storeState(a.pkg);
                    const msg = storeMsg && storeMsg.pkg === a.pkg ? storeMsg.kind : '';
                    return (
                      <View key={a.pkg} style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 12, backgroundColor: K.card, borderRadius: 18, padding: 12, marginBottom: 10, minHeight: 64 }}>
                        <View style={{ width: 44, height: 44, borderRadius: 15, backgroundColor: KIDC[CATALOG.findIndex((x) => x.pkg === a.pkg) % KIDC.length] || K.accent, alignItems: 'center', justifyContent: 'center' }}>
                          <AppMark pkg={a.pkg} label={catName(c, a, lang)} size={30} />
                        </View>
                        <View style={{ flex: 1, alignItems: rtl ? 'flex-end' : 'flex-start' }}>
                          <Text style={{ color: K.text, fontSize: 15.5, fontWeight: '600', textAlign: rtl ? 'right' : 'left' }} numberOfLines={1}>{catName(c, a, lang)}</Text>
                          <Text style={{ color: K.sub, fontSize: 11.5, marginTop: 2, flexShrink: 1, textAlign: rtl ? 'right' : 'left' }} numberOfLines={1}>{shortPkg(a.pkg)}</Text>
                          {leftFor(a.pkg) !== null ? <Text style={{ color: K.sub, fontSize: 11, marginTop: 3 }} numberOfLines={1}>{L(kidDur(leftFor(a.pkg)) + ' left today', kidDur(leftFor(a.pkg)) + ' فاضلة النهارده')}</Text> : null}
                          {state === 'blocked' ? <Text style={{ color: K.accent, fontSize: 11, marginTop: 3, fontWeight: '700' }} numberOfLines={2}>{L('Blocked by your parent', 'مقفول من ولي أمرك')}</Text> : null}
                          {msg === 'opened' ? <Text style={{ color: K.sub, fontSize: 11.5, marginTop: 3 }} numberOfLines={2}>{L('Play Store is open. Install it there within 5 minutes.', 'المتجر اتفتح. ثبّته من هناك في خلال ٥ دقايق.')}</Text> : null}
                          {msg === 'cannot' ? <Text style={{ color: K.sub, fontSize: 11.5, marginTop: 3 }} numberOfLines={2}>{L('This phone is not set up as the child phone yet, so installing cannot work.', 'الموبايل ده لسه مش متظبط كموبايل الطفل، فالتثبيت مش هيشتغل.')}</Text> : null}
                          {msg === 'ask' ? <Text style={{ color: K.sub, fontSize: 11.5, marginTop: 3 }} numberOfLines={2}>{L('Ask your parent to allow it.', 'اطلب من ولي أمرك يسمح بيه.')}</Text> : null}
                          {msg === 'sending' ? <Text style={{ color: K.sub, fontSize: 11.5, marginTop: 3 }} numberOfLines={2}>{L('Sending…', 'بيبعت…')}</Text> : null}
                          {msg === 'sent' ? <Text style={{ color: K.sub, fontSize: 11.5, marginTop: 3 }} numberOfLines={2}>{L('Sent. Your parent will see it.', 'اتبعت. ولي أمرك هيشوف الطلب.')}</Text> : null}
                          {msg === 'failed' ? <Text style={{ color: K.accent, fontSize: 11.5, marginTop: 3, fontWeight: '700' }} numberOfLines={2}>{L('Not sent. Check the internet and try again.', 'ماتبعتش. اتأكد من النت وجرب تاني.')}</Text> : null}
                          {msg === 'phoneonly' ? <Text style={{ color: K.sub, fontSize: 11.5, marginTop: 3 }} numberOfLines={2}>{L('Opening and installing happen on the child phone.', 'الفتح والتثبيت بيحصلوا على موبايل الطفل.')}</Text> : null}
                          {msg === 'yes' ? <Text style={{ color: '#1F8A5B', fontSize: 11.5, marginTop: 3, fontWeight: '700' }} numberOfLines={2}>{L('Your parent allowed it.', 'ولي أمرك سمح بيه.')}</Text> : null}
                          {msg === 'no' ? <Text style={{ color: K.accent, fontSize: 11.5, marginTop: 3, fontWeight: '700' }} numberOfLines={2}>{L('Your parent said not now.', 'ولي أمرك قال مش دلوقتي.')}</Text> : null}
                        </View>
                        {state === 'blocked' ? <KidBtn muted title={L('Blocked', 'مقفول')} onPress={() => askFor(a.pkg)} />
                          : state === 'installed' ? <KidBtn title={L('Open', 'افتح')} onPress={() => { if (!SG.available) { setStoreMsg({ pkg: a.pkg, kind: 'phoneonly' }); return; } try { SG.launchApp(a.pkg); } catch (e) { } }} />
                            : state === 'install' ? <KidBtn title={L('Install', 'تثبيت')} onPress={() => askInstall(a.pkg)} />
                              : <KidBtn kind="outline" title={L('Ask parent', 'اطلب سماح')} onPress={() => askFor(a.pkg)} />}
                      </View>
                    );
                  })}
                </View>
              );
            })}
          </ScrollView>
        </>)}

        {screen === 'settings' && (<>
          {header(tr('Settings'), true)}
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 18 }}>
            <Text style={KIDST.sub}>{tr('Only what your parent allows. Protection cannot be switched off here.')}</Text>
            <View style={{ height: 14 }} />
            <View style={[KIDST.rowBetween, rtl && { flexDirection: 'row-reverse' }, { minHeight: 52 }]}><Text style={KIDST.p}>{tr('Language')}</Text><View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 10 }}><Text style={[KIDST.p, { fontWeight: '700' }]}>{lang === 'ar' ? 'العربي' : 'English'}</Text><KidBtn kind="ghost" title={L('Change', 'غيّر')} onPress={onLang} /></View></View>
            <View style={[KIDST.rowBetween, rtl && { flexDirection: 'row-reverse' }, { minHeight: 52 }]}><Text style={KIDST.p}>{tr('Look')}</Text><KidBtn kind="ghost" title={theme === 'dark' ? tr('Light') : tr('Dark')} onPress={onTheme} /></View>
            <View style={[KIDST.rowBetween, rtl && { flexDirection: 'row-reverse' }, { minHeight: 52 }]}><Text style={KIDST.p}>{tr('Screen time left today')}</Text><Text style={KIDST.p}>{kidDur(left)}</Text></View>
            <View style={[KIDST.rowBetween, rtl && { flexDirection: 'row-reverse' }, { minHeight: 52 }]}><Text style={KIDST.p}>{tr('Daily limit')}</Text><Text style={KIDST.p}>{kidDur(info.allowed || 0)}</Text></View>
            <View style={[KIDST.rowBetween, rtl && { flexDirection: 'row-reverse' }, { minHeight: 52 }]}><Text style={KIDST.p}>{tr('Notifications')}</Text><View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 8 }}><Text style={[KIDST.p, { color: K.sub }]}>{st.notifAccess ? tr('On') : tr('Off')}</Text><KidSwitch on={!!st.notifAccess} K={K} /></View></View>
            {SG.wallAllowed() ? (<>
              <Text style={[KIDST.p, { marginTop: 16, fontWeight: '700' }]}>{tr('Wallpaper')}</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                {KIDWALLS.map((w) => (
                  <Pressable key={w} onPress={() => { setWall(w); try { SG.setWallpaper(w); } catch (e) { } }} style={({ pressed }) => [{ width: 54, height: 54, borderRadius: 18, overflow: 'hidden', borderWidth: wall === w ? 3 : 1, borderColor: wall === w ? K.accent : K.border }, pressed && { opacity: 0.8 }]}>
                    <KidWall kind={w} dark={theme === 'dark'} />
                  </Pressable>
                ))}
              </View>
            </>) : null}
            <Text style={[KIDST.sub, { marginTop: 12 }]}>{tr('To change any of this, ask your parent for the PIN.')}</Text>
          </ScrollView>
        </>)}

        {screen === 'phone' && (<>
          {header(tr('Phone'), true)}
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 18 }}>
            <Text style={KIDST.sub}>{tr('Only the contacts your parent allowed. Emergency numbers always work.')}</Text>
            <View style={{ height: 12 }} />
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              {emergency.slice(0, 3).map((n) => (
                <Pressable key={n} onPress={() => askDial(n, tr('Emergency'))} style={({ pressed }) => [{ flex: 1, minHeight: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E5484D' }, pressed && { opacity: 0.85 }]}>
                  <RNText style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>{n}</RNText>
                  <RNText style={{ color: 'rgba(255,255,255,.9)', fontSize: 10.5 }}>{tr('Emergency')}</RNText>
                </Pressable>
              ))}
            </View>
            {contacts.length === 0 ? <Text style={KIDST.sub}>{tr('No contacts yet. Ask your parent to add them.')}</Text> : contacts.map((c, i) => (
              <View key={(c.number || '') + i} style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 12, backgroundColor: K.card, borderRadius: 20, padding: 12, marginBottom: 10, minHeight: 66 }}>
                <View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: K.accent2, alignItems: 'center', justifyContent: 'center' }}>
                  <RNText style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>{String(c.name || '?').charAt(0)}</RNText>
                </View>
                <View style={{ flex: 1, alignItems: rtl ? 'flex-end' : 'flex-start' }}>
                  <RNText style={{ color: K.text, fontSize: 15.5, fontWeight: '700', textAlign: rtl ? 'right' : 'left' }} numberOfLines={1}>{c.name}</RNText>
                  <RNText style={{ color: K.sub, fontSize: 12.5, marginTop: 2, textAlign: rtl ? 'right' : 'left' }} numberOfLines={1}>{c.number}</RNText>
                </View>
                <Pressable onPress={() => askDial(c.number, c.name)} style={({ pressed }) => [{ width: 46, height: 46, borderRadius: 16, backgroundColor: '#37C9A1', alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.85 }]}>
                  <Icon name="chat" size={20} color="#fff" />
                </Pressable>
              </View>
            ))}
          </ScrollView>
        </>)}

        {screen === 'recents' && (<>
          {header(tr('Recent apps'), true)}
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 18 }}>
            {recent.length === 0 ? <Text style={KIDST.sub}>{tr('Nothing opened yet.')}</Text> : recent.map((pkg) => {
              const a = apps.filter((x) => x.pkg === pkg)[0] || { pkg, label: pkg };
              return (
                <Pressable key={pkg} onPress={() => openApp(pkg)} style={({ pressed }) => [{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 12, backgroundColor: K.card, borderRadius: 18, padding: 12, marginBottom: 10, minHeight: 64 }, pressed && { opacity: 0.75 }]}>
                  <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: K.accent, alignItems: 'center', justifyContent: 'center' }}>
                    <RNText style={{ color: '#fff', fontSize: 17, fontWeight: '800' }}>{String(a.label || '?').charAt(0)}</RNText>
                  </View>
                  <Text style={{ color: K.text, fontSize: 15.5, flex: 1, textAlign: rtl ? 'right' : 'left' }} numberOfLines={1}>{a.label}</Text>
                  <View style={{ transform: [{ scaleX: rtl ? -1 : 1 }] }}><Icon name="next" size={17} color={K.sub} /></View>
                </Pressable>
              );
            })}
            {recent.length ? <View style={{ marginTop: 6 }}><KidBtn kind="ghost" title={tr('Clear')} onPress={() => { setRecent([]); AsyncStorage.removeItem('sg_recent').catch(() => { }); }} /></View> : null}
          </ScrollView>
        </>)}
      </Animated.View>

      {/* Dock sits above the navigation bar; the bar is the very bottom edge, with the
          home indicator line under it. Nothing goes below it but the phone's own gesture area. */}
      {screen === 'home' && (
        <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-around', marginHorizontal: 16, marginBottom: 8, paddingVertical: 12, borderRadius: 24, backgroundColor: K.card }}>
          {dock.map(([icon, label, fn]) => (
            <DockItem key={label} icon={icon} label={label} K={K} onPress={fn} />
          ))}
        </View>
      )}

      <View style={{ paddingHorizontal: 8, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: K.border, backgroundColor: K.bg }}>
        <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center' }}>
          <NavItem K={K} icon="back" flip={rtl} onPress={() => { if (cc) { setCc(false); return; } if (shade) { closeShade(); return; } if (screen !== 'home') setScreen('home'); }} />
          <NavItem K={K} icon="home" onPress={() => { setCc(false); closeShade(); setScreen('home'); }} />
          <NavItem K={K} icon="dots" onPress={() => { setCc(false); closeShade(); setScreen('recents'); }} />
        </View>
        <View style={{ alignSelf: 'center', width: 134, height: 5, borderRadius: 3, backgroundColor: K.border, marginTop: 4, marginBottom: 7 }} />
      </View>

      {/* Notification shade: rounded grouped cards over a soft blurred backdrop, big touch targets. */}
      {cc && (
        <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 60, elevation: 60, transform: [{ translateY: ccY }] }]}>
        <ControlCentre
          sys={sys}
          shell={shell} hidden={hid}
          brightness={bright} setBrightness={(v) => { setBright(v); try { SG.setBrightness(Math.round(v * 100)); } catch (e) { } }}
          volume={vol} setVolume={(v) => { setVol(v); if (!SG.setVolume(Math.round(v * 100))) setTip(tr('Volume did not change on this device.')); }}
          torch={torch} setTorch={(v) => { if (SG.setTorch(v)) setTorch(v); else setTip(tr('This device has no flashlight.')); }}
          onPanel={(k) => {
            if (SG.openPanel(k)) return;
            const hasPanel = ['wifi', 'bluetooth', 'airplane', 'data', 'volume', 'nfc', 'battery', 'focus', 'camera', 'clock', 'settings'].indexOf(k) >= 0;
            setTip(tr(hasPanel ? 'This phone has no panel for that.' : 'Not in this build yet.'));
          }}
          onLock={() => { if (SG.lockScreen()) closeCc(); else setTip(tr('Screen lock needs SafeGuard as device owner.')); }}
          tip={tip}
          onClose={closeCc}
        />
        </Animated.View>
      )}
      {shade && (
        <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 55, elevation: 55, userSelect: 'none' }, WEB ? { WebkitUserSelect: 'none' } : null]} {...shadePan.panHandlers}>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#14100C', opacity: shadeP.interpolate({ inputRange: [0, 1], outputRange: [0, 0.16] }) }]} />
          {/* The whole screen goes to glass, so the wallpaper colours read through the shade
              and nothing of the home screen stays sharp behind it. */}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: cc ? 'rgba(255,255,255,.62)' : 'rgba(255,255,255,.18)' }, WEB ? { backdropFilter: cc ? 'blur(40px)' : 'blur(26px)', WebkitBackdropFilter: cc ? 'blur(40px)' : 'blur(26px)' } : null]} />
          <Animated.View style={{ flex: 1, transform: [{ translateY: shadeY }], opacity: cc ? 0 : 1 }}>
            {!WEB && <BlurView intensity={34} tint={theme === 'dark' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />}
            <View style={{ flex: 1, paddingTop: SAFE_TOP + 10 }}>
              <View style={{ paddingHorizontal: 22 }}>
                <RNText style={{ color: K.text, fontSize: 70, fontWeight: '200', letterSpacing: -2, lineHeight: 76 }}>{hhmm2}</RNText>
                <RNText style={{ color: K.sub, fontSize: 14.5, fontWeight: '600', marginTop: 2 }}>{d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</RNText>
              </View>

              <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16, marginTop: 16 }}>
                <KGlass style={{ flex: 1, paddingVertical: 11, paddingHorizontal: 14 }} radius={22} fill="rgba(255,255,255,.66)">
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <CcIcon name="sun" size={17} color={K.accent} />
                    <RNText style={{ color: K.text, fontSize: 19, fontWeight: '700' }}>{'24°'}</RNText>
                  </View>
                  <RNText style={{ color: K.sub, fontSize: 11.5, fontWeight: '600', marginTop: 2 }}>{tr('Clear sky')}</RNText>
                </KGlass>
                <KGlass style={{ flex: 1, paddingVertical: 11, paddingHorizontal: 14 }} radius={22} fill="rgba(255,255,255,.66)">
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <CcIcon name="battery" size={17} color={K.accent} />
                    <RNText style={{ color: K.text, fontSize: 19, fontWeight: '700' }}>{(sys.battery == null ? 78 : sys.battery) + '%'}</RNText>
                  </View>
                  <RNText style={{ color: K.sub, fontSize: 11.5, fontWeight: '600', marginTop: 2 }}>{tr('Battery')}</RNText>
                </KGlass>
              </View>

              <KGlass style={{ flex: 1, marginTop: 14, marginHorizontal: 12, marginBottom: 6 }} radius={30}>
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 }}>
                  <RNText style={{ flex: 1, color: K.text, fontSize: 13, fontWeight: '800', opacity: 0.62, letterSpacing: 0.3 }}>{tr('Notifications')}</RNText>
                  <APress onPress={openCc} onPressIn={ctIn} onPressOut={ctOut} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, minHeight: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.28)', transform: [{ scale: ctSc }] }}>
                    <Icon name="gear" size={13} color={K.text} />
                    <RNText style={{ color: K.text, fontSize: 12, fontWeight: '700' }}>{tr('Controls')}</RNText>
                  </APress>
                  {live.length > 0 ? (
                    <APress onPress={() => setGone(live.map((n, i) => (n.pkg || '') + '|' + (n.at || 0) + '|' + i))} onPressIn={clIn} onPressOut={clOut} style={{ marginLeft: 10, minHeight: 32, justifyContent: 'center', transform: [{ scale: clSc }] }}>
                      <RNText style={{ color: K.accent, fontSize: 12, fontWeight: '800' }}>{tr('Clear all')}</RNText>
                    </APress>
                  ) : null}
                </View>
                <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 12 }}>
                  {live.length === 0 ? (
                    <View style={{ alignItems: 'center', paddingVertical: 36 }}>
                      <View style={{ width: 58, height: 58, borderRadius: 20, backgroundColor: 'rgba(255,255,255,.3)', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}><Icon name="up" size={24} color={K.sub} /></View>
                      <RNText style={{ color: K.sub, fontSize: 14.5 }}>{tr('No notifications.')}</RNText>
                    </View>
                  ) : live.map((n, i) => {
                    const key = (n.pkg || '') + '|' + (n.at || 0) + '|' + i;
                    const from = Math.min(0.6, i * 0.14);
                    const op = noteIn.interpolate({ inputRange: [from, from + 0.4], outputRange: [0, 1], extrapolate: 'clamp' });
                    const ty = noteIn.interpolate({ inputRange: [from, from + 0.4], outputRange: [18, 0], extrapolate: 'clamp' });
                    return (
                      <Animated.View key={key} style={{ opacity: op, transform: [{ translateY: ty }] }}>
                        <APress onPress={() => setGone((cur) => cur.concat([key]))} style={{ backgroundColor: 'rgba(255,255,255,.68)', borderRadius: 22, paddingVertical: 13, paddingHorizontal: 15, marginBottom: 10, minHeight: 74, borderWidth: 1, borderColor: 'rgba(255,255,255,.85)' }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                            <View style={{ width: 26, height: 26, borderRadius: 9, backgroundColor: K.accent, alignItems: 'center', justifyContent: 'center' }}>
                              <RNText style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>{String(n.app || '?').charAt(0)}</RNText>
                            </View>
                            <RNText style={{ color: K.sub, fontSize: 12.5, fontWeight: '700', flex: 1 }} numberOfLines={1}>{n.app}</RNText>
                            <RNText style={{ color: K.sub, fontSize: 11.5 }}>{clock(n.at)}</RNText>
                          </View>
                          {!!n.title && <RNText style={{ color: K.text, fontSize: 15.5, fontWeight: '700' }} numberOfLines={1}>{n.title}</RNText>}
                          {!!n.text && <RNText style={{ color: K.text, fontSize: 14, opacity: 0.82, marginTop: 3, lineHeight: 20 }} numberOfLines={3}>{n.text}</RNText>}
                        </APress>
                      </Animated.View>
                    );
                  })}
                </ScrollView>
              </KGlass>

              <APress onPress={closeShade} onPressIn={hdIn} onPressOut={hdOut} style={{ alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 40, transform: [{ scale: hdSc }] }}>
                <View style={{ width: 134, height: 5, borderRadius: 3, backgroundColor: K.border }} />
              </APress>
            </View>
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
}

// ---------- Device Owner card (parent side, Protect tab) ----------
function DeviceOwnerCard({ needParent }) {
  const [st, setSt] = useState(null);
  const [pick, setPick] = useState(false);
  const [apps, setApps] = useState([]);
  const [sel, setSel] = useState([]);
  const [note, setNote] = useState('');
  const read = () => { try { setSt(JSON.parse(SG.deviceOwnerInfo() || '{}')); } catch (e) { setSt({}); } };
  useEffect(() => {
    read();
    try { setSel(JSON.parse(SG.getBlockedApps() || '[]')); } catch (e) { }
    const id = setInterval(read, 2500);
    return () => clearInterval(id);
  }, []);
  const ownerNow = !!(st && st.owner);
  // A device owner admin is not removable by default; allow it so adb can also drop it.
  useEffect(() => { if (ownerNow) SG.allowAdminRemoval(); }, [ownerNow]);
  if (!SG.available) return null;
  const owner = ownerNow;
  const cmd = 'adb shell dpm set-device-owner ' + ((st && st.adminComponent) || 'com.safeguard.app/expo.modules.safeguard.SafeGuardAdmin');
  const copy = () => { Clipboard.setStringAsync(cmd).then(() => setNote(tr('Copied'))).catch(() => { }); };
  const openPick = () => {
    try {
      const list = JSON.parse(SG.getLaunchableApps() || '[]').filter((a) => a && a.pkg && a.pkg !== 'com.safeguard.app');
      list.sort((a, b) => String(a.label || '').localeCompare(String(b.label || ''), 'ar'));
      setApps(list);
    } catch (e) { setApps([]); }
    setPick(true);
  };
  const toggle = (pkg) => setSel((cur) => (cur.indexOf(pkg) > -1 ? cur.filter((x) => x !== pkg) : cur.concat([pkg])));

  if (pick) {
    return (
      <Glass>
        <Text style={s.h2}>{tr('Apps the child cannot open')}</Text>
        <Text style={s.sub}>{tr('Picked apps disappear from the phone. Untick to give one back.')}</Text>
        <View style={{ height: 8 }} />
        {apps.map((a) => (
          <Pressable key={a.pkg} onPress={() => toggle(a.pkg)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9 }, pressed && { opacity: 0.7 }]}>
            <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: sel.indexOf(a.pkg) > -1 ? T.accent : T.border2, backgroundColor: sel.indexOf(a.pkg) > -1 ? T.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              {sel.indexOf(a.pkg) > -1 ? <Icon name="check" size={13} color="#fff" sw={3} /> : null}
            </View>
            <Text style={{ color: T.text, fontSize: 15, flex: 1 }} numberOfLines={1}>{a.label}</Text>
          </Pressable>
        ))}
        <View style={[s.row, { marginTop: 10 }]}>
          <Btn small kind="ghost" title={tr('Cancel')} onPress={() => setPick(false)} />
          <Btn small title={tr('Save')} onPress={() => needParent(() => { SG.setBlockedApps(sel); setPick(false); read(); })} />
        </View>
      </Glass>
    );
  }

  return (
    <Glass>
      <Text style={s.h2}>{tr('3. Locked home (Device Owner)')}</Text>
      <Text style={s.sub}>{tr('Turns SafeGuard into the phone itself for the child: its own home screen and app grid, no stock Android shell, no uninstall, and no way out without the parent PIN.')}</Text>
      <View style={[s.badge, !owner && s.badgeRed, { alignSelf: 'flex-start', marginVertical: 8 }]}><Text style={s.badgeText}>{owner ? '● ' + tr('Device owner') : '● ' + tr('Not set up')}</Text></View>
      {!owner ? (<>
        <Text style={s.p}>{tr('This is a one-time setup on a freshly reset phone, from a computer with adb. The app cannot give itself this power, by design.')}</Text>
        <View style={{ backgroundColor: T.fill, borderRadius: 12, padding: 10, marginVertical: 8 }}>
          <Text style={{ color: T.text, fontSize: 11.5, fontFamily: Platform.OS === 'android' ? 'monospace' : undefined }}>{cmd}</Text>
        </View>
        <View style={s.row}><Btn small kind="ghost" title={tr('Copy')} onPress={copy} /><Btn small kind="ghost" title={tr('App info')} onPress={() => SG.openAppInfo()} /></View>
        {!!note && <Text style={s.sub}>{note}</Text>}
      </>) : (<>
        <View style={s.rowBetween}><Text style={s.p}>{tr('Home app')}</Text><Text style={s.p}>{st.home ? '● ' + tr('Yes') : '○ ' + tr('No')}</Text></View>
        <View style={s.rowBetween}><Text style={s.p}>{tr('Locked home for the child')}</Text><Text style={s.p}>{st.childHome ? '● ' + tr('On') : '○ ' + tr('Off')}</Text></View>
        <View style={s.rowBetween}><Text style={s.p}>{tr('Kiosk lock')}</Text><Text style={s.p}>{st.lockTask ? '● ' + tr('Locked') : '○ ' + tr('Open')}</Text></View>
        <View style={[s.row, { marginTop: 10 }]}>
          <Btn small title={st.childHome ? tr('Turn child home off') : tr('Turn child home on')} onPress={() => needParent(() => { const was = st.childHome; SG.setChildHome(!was); if (!was) seedBlockedDefaults(); read(); })} />
        </View>
        <View style={[s.row, { marginTop: 8 }]}>
          <Btn small kind="ghost" title={tr('Start kiosk')} onPress={() => needParent(() => { SG.startKiosk(sel); read(); })} />
          <Btn small kind="ghost" title={tr('Stop kiosk')} onPress={() => needParent(() => { SG.stopKiosk(); read(); })} />
        </View>
        <View style={[s.row, { marginTop: 8 }]}>
          <Btn small kind="ghost" title={tr('Apps to block') + ' (' + (st.blocked || []).length + ')'} onPress={() => needParent(openPick)} />
        </View>
        <Text style={s.sub}>{tr('The device lock screen itself cannot be replaced without a custom ROM; this can only switch it off so the child lands straight in SafeGuard.')}</Text>
        <View style={[s.row, { marginTop: 10 }]}>
          <Btn small kind="ghost" title={tr('Remove device owner')} onPress={() => needParent(() => {
            Alert.alert(tr('Remove device owner?'), tr('The phone goes back to normal Android and the child home stops. You can set it up again later.'), [
              { text: tr('Cancel'), style: 'cancel' },
              { text: tr('Remove'), style: 'destructive', onPress: () => { SG.releaseDeviceOwner(); read(); } },
            ]);
          })} />
        </View>
      </>)}
    </Glass>
  );
}


// The one default Ahmed asked for: TikTok is blocked until a parent allows it.
// Written into the real block list (which hides the app through device owner), once.
const TIKTOK_PKG = 'com.zhiliaoapp.musically';
const seedBlockedDefaults = async () => {
  try {
    const done = await AsyncStorage.getItem('sg_block_seed_v1');
    if (done) return;
    let cur = [];
    try { cur = JSON.parse(SG.getBlockedApps() || '[]'); } catch (e) { cur = []; }
    if (!Array.isArray(cur)) cur = [];
    if (cur.indexOf(TIKTOK_PKG) === -1) SG.setBlockedApps(cur.concat([TIKTOK_PKG]));
    await AsyncStorage.setItem('sg_block_seed_v1', '1');
  } catch (e) { }
};

// ---------- Store, calls, notifications (parent side, Protect tab) ----------
function KidExtraCard({ needParent }) {
  const [own, setOwn] = useState({});
  const [calls, setCalls] = useState({});
  const [nn, setNn] = useState('');
  const [num, setNum] = useState('');
  const [pkg, setPkg] = useState('');
  const read = () => {
    try { setOwn(JSON.parse(SG.deviceOwnerInfo() || '{}')); } catch (e) { setOwn({}); }
    try { setCalls(JSON.parse(SG.callsInfo() || '{}')); } catch (e) { setCalls({}); }
  };
  useEffect(() => { read(); const id = setInterval(read, 3000); return () => clearInterval(id); }, []);
  if (!SG.available || !own.owner) return null;
  const contacts = calls.contacts || [];
  const pending = own.lastBlocked || '';
  const add = () => {
    if (!nn.trim() || !num.trim()) return;
    const next = contacts.concat([{ name: nn.trim(), number: num.trim() }]);
    needParent(() => { SG.setContacts(JSON.stringify(next)); setNn(''); setNum(''); read(); });
  };
  const drop = (i) => needParent(() => { SG.setContacts(JSON.stringify(contacts.filter((_, k) => k !== i))); read(); });
  return (
    <Glass>
      <Text style={s.h2}>{tr('Store, calls and notifications')}</Text>

      <Text style={[s.p, { marginTop: 10, fontWeight: '700' }]}>{tr('App store')}</Text>
      <Text style={s.sub}>{tr('The child can never open the Play Store freely. Each install needs your OK first.')}</Text>
      {!!pending && (
        <View style={{ backgroundColor: T.fill, borderRadius: 12, padding: 10, marginTop: 8 }}>
          <Text style={{ color: T.text, fontSize: 13 }}>{tr('Waiting for your OK')}: {pending}</Text>
          <View style={[s.row, { marginTop: 8 }]}>
            <Btn small title={tr('Allow 10 minutes')} onPress={() => needParent(() => { SG.installWindow(pending, 10); read(); })} />
            <Btn small kind="ghost" title={tr('No')} onPress={() => needParent(() => { SG.closeInstallWindow(); read(); })} />
          </View>
        </View>
      )}
      <IconField icon="globe" placeholder={tr('Package name, e.g. com.duolingo')} value={pkg} onChangeText={setPkg} autoCapitalize="none" />
      <View style={s.row}>
        <Btn small title={tr('Allow install')} onPress={() => needParent(() => { if (pkg.trim()) SG.installWindow(pkg.trim(), 10); setPkg(''); read(); })} />
        <Btn small kind="ghost" title={tr('Close store')} onPress={() => needParent(() => { SG.closeInstallWindow(); read(); })} />
      </View>

      <View style={{ height: 14 }} />
      <Text style={[s.p, { fontWeight: '700' }]}>{tr('Calls')}</Text>
      <Text style={s.sub}>{tr('Only these contacts can call or be called. Emergency numbers always work.')}</Text>
      {contacts.map((c, i) => (
        <View key={i} style={[s.rowBetween, { minHeight: 40 }]}>
          <Text style={s.p} numberOfLines={1}>{c.name} · {c.number}</Text>
          <Pressable onPress={() => drop(i)} hitSlop={8}><RNText style={{ color: T.sub, fontSize: 18, paddingHorizontal: 4 }}>×</RNText></Pressable>
        </View>
      ))}
      <View style={s.row}>
        <IconField icon="chat" placeholder={tr('Name')} value={nn} onChangeText={setNn} />
      </View>
      <View style={s.row}>
        <IconField icon="globe" placeholder={tr('Number')} value={num} onChangeText={setNum} keyboardType="phone-pad" />
      </View>
      <View style={s.row}>
        <Btn small kind="ghost" title={tr('Add contact')} onPress={add} />
      </View>
      <View style={s.row}>
        <Btn small kind="ghost" title={tr('Grant call permissions')} onPress={() => needParent(() => SG.grantCallPerms())} />
      </View>
      <View style={s.row}>
        <Btn small title={calls.guard ? tr('Stop call guard') : tr('Start call guard')} onPress={() => needParent(() => { if (calls.guard) SG.stopCallGuard(); else SG.startCallGuard(); read(); })} />
      </View>
      <Text style={s.sub}>{tr('Blocking an incoming call from a number that is not on the list is best-effort: Android lets the phone ring first, and some phones do not allow it at all.')}</Text>

      <View style={{ height: 14 }} />
      <Text style={[s.p, { fontWeight: '700' }]}>{tr('Child home')}</Text>
      <View style={s.rowBetween}><Text style={s.p}>{tr('Child can change the wallpaper')}</Text><Switch value={!!own.wallAllowed} onValueChange={(v) => needParent(() => { SG.setWallAllowed(v); read(); })} /></View>
      <Text style={s.sub}>{tr('Tiles the child can use in the control centre')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
        {[['torch', 'Flashlight'], ['lock', 'Lock'], ['timer', 'Timer'], ['calc', 'Calculator'], ['camera', 'Camera'], ['scan', 'Scan'], ['mirror', 'Mirror'], ['battery', 'Low power'], ['record', 'Record'], ['qr', 'QR']].map(([k, label]) => {
          const on = (own.hiddenTiles || []).indexOf(k) === -1;
          return (
            <Pressable key={k} onPress={() => needParent(() => {
              const cur = own.hiddenTiles || [];
              const next = on ? cur.concat([k]) : cur.filter((x) => x !== k);
              SG.setHiddenTiles(next.join(','));
              read();
            })} style={({ pressed }) => [{ paddingHorizontal: 12, minHeight: 38, borderRadius: 14, justifyContent: 'center', backgroundColor: on ? T.accent : T.fill, opacity: pressed ? 0.7 : 1 }]}>
              <Text style={{ color: on ? '#fff' : T.sub, fontSize: 13, fontWeight: '600' }}>{tr(label)}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ height: 14 }} />
      <Text style={[s.p, { fontWeight: '700' }]}>{tr('Notification shade')}</Text>
      <Text style={s.sub}>{own.notifAccess ? tr('Connected. The child sees notifications inside SafeGuard.') : tr('Not connected yet. Turn on SafeGuard in notification access so the shade shows real notifications.')}</Text>
      {!own.notifAccess && <View style={s.row}><Btn small title={tr('Open notification access')} onPress={() => SG.openNotifAccess()} /></View>}
    </Glass>
  );
}

// ---------- Home / time ----------
function HomeCards({ onGo }) {
  const items = [
    ['chat', WEB ? (T.tint === 'light' ? '#1B2B4A' : '#6C7BFF') : '#30D158', 'Chat and groups', 'Chats, groups and status with your friends', () => onGo('chat'), null],
    ['globe', WEB ? (T.tint === 'light' ? '#3D5A80' : '#27D3B5') : '#0A84FF', 'DNS filter', 'Block adult sites on this device', () => onGo('dns'), null],
    ['shield', WEB ? '#FFB547' : '#FF9F0A', 'Profanity protection', "Bad words are blocked in chat. Parents can read their children's chats.", null, 'Always on'],
  ];
  return (
    <Glass flush>
      {items.map(([icon, col, title, body, onPress, tag], i) => (
        <Pressable key={title} onPress={onPress || undefined} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14 }, pressed && onPress && { backgroundColor: T.fill }]}>
          <View style={{ width: WEB ? 40 : 34, height: WEB ? 40 : 34, borderRadius: WEB ? 13 : 8, backgroundColor: col, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={20} color="#fff" /></View>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, paddingRight: 14, borderBottomWidth: i < items.length - 1 ? StyleSheet.hairlineWidth : 0, borderBottomColor: T.sep }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: T.text, fontSize: 17 }}>{title}</Text>
              <Text style={{ color: T.sub, fontSize: 13, marginTop: 2 }}>{body}</Text>
            </View>
            {tag ? <Text style={{ color: T.ok, fontSize: 14, fontWeight: '600' }}>{tag}</Text> : <Icon name="next" size={16} color={T.sub} />}
          </View>
        </Pressable>
      ))}
    </Glass>
  );
}

function Home({ info, parent, needParent, onLock, top }) {
  const limitSec = info.allowed;
  const pct = Math.min(1, info.used / Math.max(1, limitSec));
  const R = 82, C = 2 * Math.PI * R;
  const left = Math.max(0, limitSec - info.used);
  const protectionOn = info.svc;
  return (
    <ScrollView contentContainerStyle={s.page}>
      <View style={s.rowBetween}>
        <Text style={s.h1}>{brand()}</Text>
        <Btn small kind="ghost" title={parent ? 'Lock now' : 'Parent'} onPress={() => (parent ? onLock() : needParent(() => {}))} />
      </View>
      {top}
      <Glass style={{ alignItems: 'center' }}>
        <View style={{ width: 190, height: 190, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={190} height={190} style={{ transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={95} cy={95} r={R} stroke={T.ring} strokeWidth={14} fill="none" />
            <Circle cx={95} cy={95} r={R} stroke={T.ringOn} strokeWidth={14} fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} />
          </Svg>
          <View style={StyleSheet.absoluteFill}><View style={s.ringText}>
            <Text style={s.big}>{fmtMin(info.used)}</Text><Text style={s.sub}>{fmtMin(left)} left today</Text>
          </View></View>
        </View>
        <View style={[s.badge, !protectionOn && s.badgeRed]}><Text style={s.badgeText}>{protectionOn ? '● Protection on' : '● Protection off, see Protect tab'}</Text></View>
      </Glass>
      <Glass>
        <Text style={s.h2}>Daily limit</Text>
        <View style={s.seg}>
          {[15, 30, 60, 120, 180].map((m) => (
            <Pressable key={m} style={[s.segItem, info.limit === m && s.segOn]} onPress={() => needParent(() => SG.setLimitMinutes(m))}>
              <Text style={[s.segText, info.limit === m && { fontWeight: '700' }]}>{m < 60 ? m + 'm' : m / 60 + 'h'}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.sub}>When time is up the phone shows a PIN screen. Only the parent PIN adds time.</Text>
        <View style={{ height: 8 }} />
        <Btn kind="ghost" title="Reset today's usage" onPress={() => needParent(() => SG.resetUsage())} />
      </Glass>
      <Glass>
        <View style={s.rowBetween}><Text style={s.p}>Harmful pages blocked</Text><Text style={s.h2}>{info.blocked}</Text></View>
      </Glass>
    </ScrollView>
  );
}

// ---------- Chat (family room, no sign-up) ----------
const MAX_FILE_B64 = 700000; // Firestore documents are limited to 1 MB
const hhmm = (ts) => { const d = ts && ts.toDate ? ts.toDate() : new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

function Field({ placeholder, ...props }) {
  return <TextInput style={[s.input, { backgroundColor: T.fill, borderRadius: 14, paddingHorizontal: 14, height: 48 }]} placeholderTextColor={T.ph} autoCapitalize="none" autoCorrect={false} {...props} placeholder={tr(placeholder)} />;
}

const authMsg = (e) => {
  const c = (e && (e.code || e.message)) || '';
  if (/email-already-in-use/.test(c)) return 'This username is taken.';
  if (/weak-password/.test(c)) return 'Password must be at least 6 characters.';
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return 'Wrong username or password.';
  if (/parent-not-found/.test(c)) return 'No parent account with that username. The parent must sign up first.';
  if (/network/.test(c)) return 'No internet connection.';
  return 'Something went wrong. Try again.';
};


function LogoMark({ size = 92, pulse }) {
  return (
    <View style={[{ width: size, height: size, borderRadius: size * 0.33, alignItems: 'center', justifyContent: 'center', backgroundColor: '#6C7BFF' }, { backgroundImage: GR() }, { boxShadow: WEB && T.tint === 'light' ? '0 20px 50px -10px rgba(27,43,74,.45)' : '0 20px 50px rgba(108,123,255,.5)' },
      pulse && { animationName: 'sgPulse', animationDuration: '2.4s', animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out' }]}>
      <Svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><Path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><Path d="M9 12l2 2 4-4" /></Svg>
    </View>
  );
}
function Splash() {
  return (
    <View style={[s.root, { alignItems: 'center', justifyContent: 'center', padding: 30 }]}>
      <LogoMark pulse />
      <RNText style={{ color: T.text, fontSize: 32, fontWeight: '800', marginTop: 22, letterSpacing: -1 }}>SafeGuard OS</RNText>
      <Text style={{ color: T.sub, fontSize: 15, marginTop: 8 }}>Chat freely. Grow safely.</Text>
      <View style={{ width: 140, height: 4, borderRadius: 4, backgroundColor: T.fill, marginTop: 34, overflow: 'hidden' }}>
        <View style={[{ width: '40%', height: 4, borderRadius: 4, animationName: 'sgSlide', animationDuration: '1.2s', animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out' }, { backgroundImage: GR() }]} />
      </View>
    </View>
  );
}
function IconField({ icon, ...p }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border2, borderRadius: 16, paddingHorizontal: 14, marginBottom: 12, width: '100%' }}>
      <Icon name={icon} size={20} color={T.sub} />
      <TextInput style={[s.input, { flex: 1, paddingHorizontal: 0, paddingVertical: 16, outlineStyle: 'none' }]} placeholderTextColor={T.ph} autoCapitalize="none" autoCorrect={false} {...p} placeholder={tr(p.placeholder)} />
    </View>
  );
}

function AuthScreen() {
  const [mode, setMode] = useState('in');
  const [f, setF] = useState({ username: '', password: '', name: '', phone: '', role: 'child', parentUsername: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const go = async () => {
    setErr('');
    const u = ChatStore.cleanUsername(f.username);
    if (!ChatStore.validUsername(u)) { setErr('Username: 3 to 20 letters, numbers or _.'); return; }
    if (f.password.length < 6) { setErr('Password must be at least 6 characters.'); return; }
    if (mode === 'up') {
      if (!f.name.trim()) { setErr('Enter your name.'); return; }
      if (containsProfanity(f.name) || containsProfanity(u)) { setErr('Choose a different name or username.'); return; }
      if (f.phone.trim().length < 6) { setErr('Enter your phone number.'); return; }
      if (f.role === 'child' && !ChatStore.validUsername(ChatStore.cleanUsername(f.parentUsername))) { setErr("Enter your parent's username."); return; }
    }
    setBusy(true);
    try {
      if (mode === 'in') await ChatStore.signIn(u, f.password);
      else await ChatStore.signUp({ ...f, username: u });
    } catch (e) { setErr(authMsg(e)); }
    setBusy(false);
  };
  if (WEB) {
    const up = mode === 'up';
    const Seg2 = ({ k, label }) => (
      <Pressable onPress={() => { setMode(k); setErr(''); }} style={[{ flex: 1, paddingVertical: 11, borderRadius: 12, alignItems: 'center' }, mode === k && { backgroundImage: GR() }]}>
        <RNText style={{ color: mode === k ? '#fff' : T.sub, fontWeight: '600', fontSize: 15 }}>{tr(label)}</RNText>
      </Pressable>
    );
    const RoleBtn = ({ k, label, icon }) => (
      <Pressable onPress={() => set('role')(k)} style={{ flex: 1, paddingVertical: 14, borderRadius: 16, alignItems: 'center', gap: 6, backgroundColor: f.role === k ? 'rgba(108,123,255,.14)' : T.glass, borderWidth: 1.5, borderColor: f.role === k ? T.accent : T.border2 }}>
        <Icon name={icon} size={22} color={f.role === k ? T.text : T.sub} />
        <RNText style={{ color: f.role === k ? T.text : T.sub, fontSize: 13, fontWeight: '600' }}>{tr(label)}</RNText>
      </Pressable>
    );
    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ alignItems: 'center', padding: 26, paddingTop: 40, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <LogoMark size={68} />
        <RNText style={{ color: T.text, fontSize: 26, fontWeight: '800', marginTop: 14, letterSpacing: -0.6 }}>{tr(up ? 'Create your account' : 'Welcome back')}</RNText>
        <Text style={{ color: T.sub, fontSize: 15, marginTop: 8, textAlign: 'center' }}>{up ? 'Parents manage, children chat safely' : 'Sign in to keep your family connected'}</Text>
        <View style={{ flexDirection: 'row', backgroundColor: T.glass, borderWidth: 1, borderColor: T.border2, borderRadius: 16, padding: 4, width: '100%', marginTop: 26, marginBottom: 16 }}>
          <Seg2 k="in" label="Sign in" /><Seg2 k="up" label="Create account" />
        </View>
        {up && <View style={{ flexDirection: 'row', gap: 10, width: '100%', marginBottom: 14 }}><RoleBtn k="parent" label="Parent" icon="home" /><RoleBtn k="child" label="Child" icon="chat" /></View>}
        {up && <IconField icon="groups" value={f.name} onChangeText={set('name')} placeholder="Your name" autoCapitalize="words" />}
        <IconField icon="chat" value={f.username} onChangeText={set('username')} placeholder="Username (letters, numbers, _)" />
        <IconField icon="shield" value={f.password} onChangeText={set('password')} placeholder="Password" secureTextEntry />
        {up && <IconField icon="status" value={f.phone} onChangeText={set('phone')} placeholder="Phone number (not verified, kept private)" keyboardType="phone-pad" />}
        {up && f.role === 'child' && <IconField icon="groups" value={f.parentUsername} onChangeText={set('parentUsername')} placeholder="Parent's username (parent signs up first)" />}
        {up && <Text style={[s.sub, { alignSelf: 'flex-start', marginBottom: 8 }]}>{f.role === 'child' ? 'Your parent can see your chats. This cannot be changed later.' : 'As a parent you can read the chats of children linked to you.'}</Text>}
        {!!err && <Text style={[s.err, { alignSelf: 'flex-start' }]}>{err}</Text>}
        <View style={{ width: '100%' }}><Btn title={busy ? '...' : up ? 'Create account' : 'Sign in'} onPress={go} disabled={busy} /></View>
        {!up && <Text style={[s.sub, { marginTop: 18, textAlign: 'center', fontSize: 12.5 }]}>Forgot your password? It cannot be reset. Create a new account.</Text>}
      </ScrollView>
    );
  }
  return (
    <ScrollView style={s.page} contentContainerStyle={{ paddingBottom: 120, gap: 10 }} keyboardShouldPersistTaps="handled">
      <Text style={s.h1}>{mode === 'in' ? 'Sign in' : 'Create account'}</Text>
      <Glass><View style={{ gap: 10 }}>
        <Field value={f.username} onChangeText={set('username')} placeholder="Username (letters, numbers, _)" />
        <Field value={f.password} onChangeText={set('password')} placeholder="Password" secureTextEntry />
        {mode === 'up' && (
          <>
            <Field value={f.name} onChangeText={set('name')} placeholder="Your name" autoCapitalize="words" />
            <Field value={f.phone} onChangeText={set('phone')} placeholder="Phone number (not verified, kept private)" keyboardType="phone-pad" />
            <View style={s.row}>
              <Btn small kind={f.role === 'child' ? undefined : 'ghost'} title="I am a child" onPress={() => set('role')('child')} />
              <Btn small kind={f.role === 'parent' ? undefined : 'ghost'} title="I am a parent" onPress={() => set('role')('parent')} />
            </View>
            {f.role === 'child' && <Field value={f.parentUsername} onChangeText={set('parentUsername')} placeholder="Parent's username (parent signs up first)" />}
            {f.role === 'child'
              ? <Text style={s.sub}>Your parent can see your chats. This cannot be changed later.</Text>
              : <Text style={s.sub}>As a parent you can read the chats of children linked to you.</Text>}
          </>
        )}
        {!!err && <Text style={s.err}>{err}</Text>}
        <Btn title={busy ? '...' : mode === 'in' ? 'Sign in' : 'Create account'} onPress={go} disabled={busy} />
        <Btn kind="ghost" title={mode === 'in' ? 'New here? Create an account' : 'I have an account'} onPress={() => { setMode(mode === 'in' ? 'up' : 'in'); setErr(''); }} />
        {mode === 'in' && <Text style={s.sub}>Forgot your password? It cannot be reset. Create a new account.</Text>}
      </View></Glass>
    </ScrollView>
  );
}

function Chat({ needParent, onRoom, sec, onHome }) {
  const [user, setUser] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [view, setView] = useState({ name: 'list' });
  useEffect(() => ChatStore.onAuth((u) => { setUser(u || null); if (!u) { setProfile(null); setView({ name: 'list' }); } }), []);
  useEffect(() => {
    if (!user) return undefined;
    let dead = false;
    (async () => {
      for (let i = 0; i < 6 && !dead; i++) {
        try { const p = await ChatStore.getProfile(user.uid); if (p) { if (!dead) setProfile(p); return; } } catch (e) { /* retry */ }
        await new Promise((r) => setTimeout(r, 800));
      }
    })();
    return () => { dead = true; };
  }, [user]);

  useEffect(() => { onRoom && onRoom(view.name === 'chat' || view.name === 'watch' || view.name === 'ai'); return () => onRoom && onRoom(false); }, [view.name]);
  useBackLayer(view.name !== 'list', () => setView({ name: view.name === 'watch' ? 'monitor' : 'list' }), view.name);
  if (user === undefined) return <View style={s.page} />;
  if (!user) return <AuthScreen />;
  if (!profile) return <View style={s.page}><Text style={s.sub}>Loading...</Text></View>;
  if (view.name === 'chat') return <ChatRoom me={profile} chat={view.chat} readOnly={false} onBack={() => setView({ name: 'list' })} />;
  if (view.name === 'ai') return <AiRoom me={profile} onBack={() => setView({ name: 'list' })} />;
  if (view.name === 'watch') return <ChatRoom me={profile} chat={view.chat} readOnly onBack={() => setView({ name: 'monitor' })} />;
  if (view.name === 'monitor') return <Monitor me={profile} onBack={() => setView({ name: 'list' })} onOpen={(chat) => setView({ name: 'watch', chat })} />;
  return <ChatList me={profile} sec={sec} onHome={onHome} onOpen={(chat) => setView({ name: chat && chat.id === 'ai' ? 'ai' : 'chat', chat })} onMonitor={() => setView({ name: 'monitor' })}
    onLogout={() => needParent(() => ChatStore.signOut())} />;
}

const AV = Platform.OS === 'web' ? ['#6C7BFF', '#27D3B5', '#FF7A9C', '#FFB547', '#9B6CFF', '#2FB4FF', '#FF5D7A'] : ['#5E5CE6', '#FF6B5B', '#30B27A', '#BF5AF2', '#FF9F0A', '#32ADE6', '#FF375F'];
// ---- browser/phone back button: close the top in-app layer instead of leaving the app
const BL = { stack: [], ignore: 0, on: false };
function useBackLayer(active, close, key) {
  const ref = useRef(close); ref.current = close;
  useEffect(() => {
    if (!WEB || typeof window === 'undefined' || !active) return undefined;
    if (!BL.on) { BL.on = true; window.addEventListener('popstate', () => { if (BL.ignore > 0) { BL.ignore -= 1; return; } const top = BL.stack.pop(); if (top) top.close(); }); }
    const layer = { close: () => ref.current() };
    BL.stack.push(layer); window.history.pushState({ sg: BL.stack.length }, '');
    return () => { const i = BL.stack.indexOf(layer); if (i >= 0) { BL.stack.splice(i, 1); BL.ignore += 1; window.history.back(); } };
  }, [active, key]);
}
const PHOTO_CACHE = {};
let PROFILE_OPEN = null;
function openProfileByUid(uid) { if (PROFILE_OPEN && uid) ChatStore.getProfile(uid).then((q) => q && PROFILE_OPEN(q)).catch(() => {}); }
function ProfileHost() {
  const [p, setP] = useState(null);
  useEffect(() => { PROFILE_OPEN = setP; return () => { if (PROFILE_OPEN === setP) PROFILE_OPEN = null; }; }, []);
  return <ProfileView profile={p} onClose={() => setP(null)} />;
}
function Avatar(props) {
  const el = <AvatarBase {...props} />;
  if (!props.uid || props.group || props.noPress || props.photo) return el;
  return <Pressable onPress={() => openProfileByUid(props.uid)} hitSlop={4}>{el}</Pressable>;
}
function AvatarBase({ name, size = WEB ? 46 : 52, group, uid, photo }) {
  const n = String(name || '?');
  const c = AV[(n.charCodeAt(0) + n.length) % AV.length];
  const [ph, setPh] = useState(uid && PHOTO_CACHE[uid] ? PHOTO_CACHE[uid] : '');
  useEffect(() => {
    if (!uid || group) return;
    if (PHOTO_CACHE[uid] !== undefined) { setPh(PHOTO_CACHE[uid]); return; }
    let on = true;
    ChatStore.getProfile(uid).then((q) => { PHOTO_CACHE[uid] = (q && q.photo) || ''; if (on) setPh(PHOTO_CACHE[uid]); }).catch(() => {});
    return () => { on = false; };
  }, [uid]);
  const br = WEB ? size * 0.34 : size / 2;
  if (photo || ph) return <Image source={{ uri: photo || ph }} style={{ width: size, height: size, borderRadius: br }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: br, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}>
      {group ? <Icon name="groups" size={size * 0.5} color="#fff" /> : <RNText style={{ color: '#fff', fontSize: size * 0.42, fontWeight: '600' }}>{n.trim().charAt(0).toUpperCase()}</RNText>}
    </View>
  );
}
const Portal = ({ children }) => (WEB && typeof document !== 'undefined' ? require('react-dom').createPortal(children, document.body) : children);
function ProfileView({ profile, onClose, actionTitle, onAction }) {
  useBackLayer(!!profile, onClose);
  if (!profile) return null;
  return (
    <Portal><Pressable onPress={onClose} style={{ position: WEB ? 'fixed' : 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(20,33,61,0.35)', alignItems: 'center', justifyContent: 'center', zIndex: 300, padding: 24 }}>
      <Pressable onPress={() => {}} style={[{ width: '100%', maxWidth: 360, borderRadius: 26, padding: 24, alignItems: 'center', gap: 6, backgroundColor: T.tint === 'light' ? 'rgba(255,255,255,0.92)' : T.navBg, borderWidth: 1, borderColor: T.border2 }, WEB && { animationName: 'sgPop', animationDuration: '.25s', animationFillMode: 'both' }]}>
        <Avatar name={profile.name} size={110} photo={profile.photo} />
        <RNText style={{ color: T.text, fontSize: 22, fontWeight: '800', marginTop: 8 }}>{profile.name || profile.username}</RNText>
        {!!profile.username && <RNText style={{ color: T.sub, fontSize: 14 }}>@{profile.username}</RNText>}
        {!!profile.bio && <RNText style={{ color: T.p, fontSize: 15, textAlign: 'center', marginTop: 6 }}>{profile.bio}</RNText>}
        {!profile.bio && <RNText style={{ color: T.sub, fontSize: 13, marginTop: 6 }}>No bio yet</RNText>}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          {!!onAction && <Btn title={actionTitle || 'Message'} onPress={onAction} />}
          <Btn kind="ghost" title="Close" onPress={onClose} />
        </View>
      </Pressable>
    </Pressable></Portal>
  );
}
function useBadges() {
  const [badges, setBadges] = useState({});
  useEffect(() => { let un = null; try { un = ChatStore.listenBadges(setBadges); } catch (e) { /* ignore */ } return () => { try { un && un(); } catch (e) { /* ignore */ } }; }, []);
  return badges;
}
/** Blue check for verified accounts. Driven by the read-only badges collection; nobody can grant it to themselves. */
function Verified({ size = 15 }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#1D9BF0', alignItems: 'center', justifyContent: 'center' }}>
      <RNText style={{ color: '#fff', fontSize: Math.round(size * 0.66), fontWeight: '900', lineHeight: Math.round(size * 0.78) }}>✓</RNText>
    </View>
  );
}
function ChatRow({ name, last, time, group, uid, onPress, onLongPress, pinned, verified, children }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(a, { toValue: 1, duration: 280, useNativeDriver: true }).start(); }, []);
  return (
    <Animated.View style={{ opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
    <Pressable onPress={onPress} onLongPress={onLongPress} delayLongPress={300} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 13 }, WEB && { padding: 12, borderRadius: 18 }, pressed && onPress && { backgroundColor: T.fill }]}>
      <Avatar name={name} group={group} uid={uid} />
      <View style={{ flex: 1, paddingVertical: WEB ? 0 : 11, borderBottomWidth: WEB ? 0 : StyleSheet.hairlineWidth, borderBottomColor: T.sep }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 }}>
            {!!pinned && <RNText style={{ fontSize: 11 }}>📌</RNText>}
            <RNText style={{ color: T.text, fontSize: WEB ? 15.5 : 17, fontWeight: WEB ? '700' : '600', flexShrink: 1 }} numberOfLines={1}>{name}</RNText>
            {!!verified && <Verified />}
          </View>
          {!!time && <RNText style={{ color: T.sub, fontSize: WEB ? 12 : 14 }}>{time}</RNText>}
        </View>
        <Text style={{ color: T.sub, fontSize: WEB ? 13.5 : 15, marginTop: 2 }} numberOfLines={1}>{last || ' '}</Text>
        {children}
      </View>
    </Pressable>
    </Animated.View>
  );
}
const RoundBtn = ({ icon, onPress, accent }) => (
  <Pressable onPress={onPress} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: accent ? T.accent : T.fill, alignItems: 'center', justifyContent: 'center' }}>
    <Icon name={icon} size={20} color={accent ? '#fff' : T.accent} sw={accent ? 2.4 : 2} />
  </Pressable>
);

function Skeleton({ w, h = 13, r = 8, style }) {
  const a = useRef(new Animated.Value(0.35)).current;
  useEffect(() => {
    const l = Animated.loop(Animated.sequence([
      Animated.timing(a, { toValue: 0.8, duration: 720, useNativeDriver: true }),
      Animated.timing(a, { toValue: 0.35, duration: 720, useNativeDriver: true }),
    ]));
    l.start();
    return () => l.stop();
  }, []);
  return <Animated.View style={[{ width: w, height: h, borderRadius: r, backgroundColor: T.fill, opacity: a }, style]} />;
}

function ChatRowSkeleton() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
      <Skeleton w={46} h={46} r={23} />
      <View style={{ flex: 1, gap: 8 }}>
        <Skeleton w="45%" h={13} />
        <Skeleton w="70%" h={11} />
      </View>
      <Skeleton w={34} h={11} />
    </View>
  );
}

function ChatList({ me, sec, onHome, onOpen, onMonitor, onLogout }) {
  const badges = useBadges();
  const [chats, setChats] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [pins, setPins] = useState([]);
  const pinKey = 'sg_pins_' + me.uid;
  useEffect(() => { AsyncStorage.getItem(pinKey).then((v) => { try { setPins(v ? JSON.parse(v) : []); } catch (e) { setPins([]); } }).catch(() => {}); }, [pinKey]);
  const togglePin = (id) => setPins((cur) => {
    const next = cur.indexOf(id) > -1 ? cur.filter((x) => x !== id) : [id].concat(cur);
    AsyncStorage.setItem(pinKey, JSON.stringify(next)).catch(() => {});
    return next;
  });
  const [adding, setAdding] = useState(false);
  const [menu, setMenu] = useState(false);
  const [uname, setUname] = useState('');
  const [found, setFound] = useState(null);
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => ChatStore.listMyChats(me.uid, (l) => { setChats(l); setLoaded(true); }, () => { setLoaded(true); setMsg('No connection to the chat server.'); }), [me.uid]);
  const start = async () => {
    setMsg('');
    const u = ChatStore.cleanUsername(uname);
    if (!u) return;
    if (u === me.username) { setMsg('That is you.'); return; }
    try {
      const other = await ChatStore.findUser(u);
      if (!other) { setMsg('No user with exactly this username.'); return; }
      setFound(other);
    } catch (e) { setMsg('Could not open the chat.'); }
  };
  const confirmFound = async () => {
    const other = found; if (!other) return;
    try {
      setMsg('Friend request sent.');
      const id = await ChatStore.openChat(me, other);
      setUname(''); setFound(null);
      onOpen({ id, title: other.name, other });
    } catch (e) { setFound(null); setMsg('Could not open the chat.'); }
  };
  return (
    <View style={[s.page, { flex: 1 }]}>
      <ProfileView profile={found} onClose={() => setFound(null)} actionTitle="Message / send request" onAction={confirmFound} />
      {!WEB && <View style={[s.row, { justifyContent: 'space-between' }]}>
        <View style={s.row}>{onHome && <RoundBtn icon="back" onPress={onHome} />}</View>
        <RoundBtn icon="dots" onPress={() => setMenu((v) => !v)} />
      </View>}
      {WEB && <View style={[s.row, { justifyContent: 'space-between', marginRight: 88 }]}>
        <Text style={s.h1}>{sec === 'groups' ? 'Groups' : sec === 'status' ? 'Status' : 'Chats'}</Text>
        <RoundBtn icon="dots" onPress={() => setMenu((v) => !v)} />
      </View>}
      {menu && (
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
          {me.role === 'parent' && <Btn small title="Monitor" onPress={() => { setMenu(false); onMonitor(); }} />}
          <Btn small kind="ghost" title="Log out" onPress={onLogout} />
        </View>
      )}
      {!WEB && <Text style={s.h1}>{sec === 'groups' ? 'Groups' : sec === 'status' ? 'Status' : 'Chats'}</Text>}
      <Text style={s.sub}>@{me.username} · {me.name}</Text>
      {WEB && sec === 'chats' && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border2, borderRadius: 16, paddingHorizontal: 14, marginVertical: 8 }}><Icon name="status" size={19} color={T.sub} /><TextInput value={q} onChangeText={setQ} placeholder={tr('Search chats')} placeholderTextColor={T.ph} style={[s.input, { flex: 1, paddingHorizontal: 0, paddingVertical: 13, outlineStyle: 'none' }]} /></View>}
      {sec === 'groups' && <GroupsSection me={me} chats={chats} onOpen={onOpen} />}
      {sec === 'status' && <StatusSection me={me} chats={chats} />}
      {sec === 'chats' && (<>
      {me.role === 'child' && <Text style={[s.sub, { marginVertical: 6 }]}>Your parent can see your chats.</Text>}
      {adding && <View style={[s.row, { marginVertical: 8 }]}>
        <View style={{ flex: 1 }}><Field value={uname} onChangeText={setUname} placeholder="Friend's exact username" onSubmitEditing={start} /></View>
        <Btn small title="Add" onPress={start} />
      </View>}
      {!!msg && <Text style={s.err}>{msg}</Text>}
      <FlatList data={(q.trim() ? chats.filter((c) => { const o = c.participants.find((p) => p !== me.uid); return (((c.names && c.names[o]) || '').toLowerCase().indexOf(q.trim().toLowerCase()) > -1); }) : chats).slice().sort((a, b) => (pins.indexOf(b.id) > -1 ? 1 : 0) - (pins.indexOf(a.id) > -1 ? 1 : 0))} keyExtractor={(c) => c.id} contentContainerStyle={{ gap: 0, paddingBottom: 110 }}
        ListHeaderComponent={<Pressable onPress={() => onOpen({ id: 'ai', title: AI_NAME, ai: true })} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 13, marginBottom: 6 }, WEB && { padding: 12, borderRadius: 18 }, pressed && { backgroundColor: T.fill }]}>
          <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: T.fab, alignItems: 'center', justifyContent: 'center', ...(WEB ? { backgroundImage: GR() } : null) }}><RNText style={{ fontSize: 20 }}>✨</RNText></View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <RNText style={{ color: T.text, fontSize: WEB ? 15.5 : 17, fontWeight: WEB ? '700' : '600' }}>{AI_NAME}</RNText>
              <Verified />
            </View>
            <RNText style={{ color: T.sub, fontSize: WEB ? 13.5 : 15, marginTop: 2 }}>Family helper, safety checks and files</RNText>
          </View>
          <View style={{ backgroundColor: T.fill, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}><RNText style={{ color: T.accent, fontSize: 11, fontWeight: '800' }}>AI</RNText></View>
        </Pressable>}
        ListEmptyComponent={!loaded
          ? <View style={{ paddingTop: 4 }}><ChatRowSkeleton /><ChatRowSkeleton /><ChatRowSkeleton /></View>
          : <Text style={s.sub}>{q.trim() ? 'No chat matches your search.' : "No chats yet. Type a friend's username above to send a request."}</Text>}
        renderItem={({ item }) => {
          const otherId = item.participants.find((p) => p !== me.uid);
          const nm = (item.names && item.names[otherId]) || 'Chat';
          if (item.status === 'declined') return null;
          if (item.status === 'pending' && item.requester !== me.uid) {
            return (
              <Glass><View style={{ gap: 8 }}>
                <Text style={s.h2}>{nm}</Text>
                <Text style={s.sub}>sent you a friend request</Text>
                <View style={s.row}>
                  <Btn small title="Accept" onPress={() => ChatStore.respond(item.id, true)} />
                  <Btn small kind="ghost" title="Decline" onPress={() => ChatStore.respond(item.id, false)} />
                </View>
              </View></Glass>
            );
          }
          return (
            <ChatRow uid={(item.participants || []).find((u) => u !== me.uid) || (item.participants || [])[0]} name={nm} verified={!!badges[otherId]} time={item.updatedAt && item.last ? hhmm(item.updatedAt) : ''} last={item.status === 'pending' ? 'Friend request sent, waiting for a reply' : item.last}
              pinned={pins.indexOf(item.id) > -1} onLongPress={() => togglePin(item.id)}
              onPress={() => onOpen({ id: item.id, title: nm })} />
          );
        }} />
      </>)}
      {sec === 'chats' && <Fab onPress={() => setAdding((v) => !v)} />}
    </View>
  );
}

const friendsOf = (me, chats) => chats.filter((c) => c.status === 'active').map((c) => {
  const uid = c.participants.find((p) => p !== me.uid);
  return { uid, name: (c.names && c.names[uid]) || '?' };
});

function GroupsSection({ me, chats, onOpen }) {
  const [groups, setGroups] = useState([]);
  const [name, setName] = useState('');
  const [pick, setPick] = useState({});
  const [msg, setMsg] = useState('');
  useEffect(() => ChatStore.listMyGroups(me.uid, setGroups, () => setMsg('No connection to the chat server.')), [me.uid]);
  const friends = friendsOf(me, chats);
  const chosen = Object.keys(pick).filter((k) => pick[k]);
  const create = async () => {
    setMsg('');
    if (name.trim().length < 2) { setMsg('Enter a group name.'); return; }
    if (containsProfanity(name)) { setMsg('Choose a different name.'); return; }
    if (!chosen.length) { setMsg('Pick at least one friend.'); return; }
    if (chosen.length > 19) { setMsg('A group can have 20 people at most.'); return; }
    try {
      const id = await ChatStore.createGroup(me, name, chosen);
      setName(''); setPick({});
      onOpen({ id, title: name.trim(), kind: 'group' });
    } catch (e) { setMsg('Could not create the group.'); }
  };
  return (
    <FlatList data={groups} keyExtractor={(g) => g.id} contentContainerStyle={{ gap: 0, paddingBottom: 110 }}
      ListHeaderComponent={
        <Glass><View style={{ gap: 8 }}>
          <Text style={s.h2}>New group</Text>
          <Field value={name} onChangeText={setName} placeholder="Group name" autoCapitalize="words" />
          <Text style={s.sub}>{friends.length ? 'Pick friends (members cannot be added later):' : 'Add friends first. Only accepted friends can join a group.'}</Text>
          <View style={s.chips}>
            {friends.map((f) => (
              <Pressable key={f.uid} style={[s.chip, pick[f.uid] && s.chipOn]} onPress={() => setPick((p) => ({ ...p, [f.uid]: !p[f.uid] }))}>
                <Text style={[s.chipText, pick[f.uid] && { color: '#fff' }]}>{f.name}</Text>
              </Pressable>
            ))}
          </View>
          {!!msg && <Text style={s.err}>{msg}</Text>}
          <Btn small title="Create group" onPress={create} />
          <Text style={s.sub}>Parents of every child in a group can read it.</Text>
        </View></Glass>}
      ListEmptyComponent={<Text style={s.sub}>No groups yet.</Text>}
      renderItem={({ item }) => (
        <ChatRow group name={item.name} time={item.updatedAt && item.last ? hhmm(item.updatedAt) : ''} last={item.last || (item.members.length + ' members')}
          onPress={() => onOpen({ id: item.id, title: item.name, kind: 'group' })} />
      )} />
  );
}

// ---- stories: seen state (per device) shared by the Status tab, its badge and the viewer
const SEEN = { ids: new Set(), subs: new Set(), uid: null,
  load(uid) { if (this.uid === uid) return; this.uid = uid; this.ids = new Set(); AsyncStorage.getItem('sg_seen_' + uid).then((v) => { try { (JSON.parse(v || '[]') || []).forEach((x) => this.ids.add(x)); } catch (e) { /* none */ } this.emit(); }); },
  add(id) { if (!this.uid || this.ids.has(id)) return; this.ids.add(id); AsyncStorage.setItem('sg_seen_' + this.uid, JSON.stringify([...this.ids].slice(-300))); this.emit(); },
  emit() { this.subs.forEach((f) => f()); } };
function useSeen(uid) {
  const [, force] = useState(0);
  useEffect(() => { SEEN.load(uid); const f = () => force((n) => n + 1); SEEN.subs.add(f); return () => SEEN.subs.delete(f); }, [uid]);
  return SEEN.ids;
}
function useUnseenCount(uid) {
  const [list, setList] = useState([]);
  const seen = useSeen(uid);
  useEffect(() => (uid ? ChatStore.listStatuses(uid, setList, () => {}) : undefined), [uid]);
  return list.filter((x) => x.uid !== uid && !seen.has(x.id) && !containsProfanity(x.text || '')).length;
}
const agoText = (ts) => { const m = Math.max(0, Math.round((Date.now() - (ts && ts.toMillis ? ts.toMillis() : Date.now())) / 60000)); return m < 1 ? 'Just now' : m < 60 ? m + ' min ago' : Math.round(m / 60) + ' h ago'; };
const STORY_REACTS = ['❤️', '😂', '😮', '😢', '👍', '🔥'];

function StoryViewer({ me, items, startAt = 0, onClose }) {
  const [i, setI] = useState(startAt);
  const [showReact, setShowReact] = useState(false);
  const [showViews, setShowViews] = useState(false);
  const [views, setViews] = useState([]);
  const [note, setNote] = useState('');
  useBackLayer(true, onClose);
  const it = items[i];
  const mine = it && it.uid === me.uid;
  const next = () => { if (i + 1 < items.length) { setI(i + 1); setShowReact(false); setShowViews(false); } else onClose(); };
  const prev = () => { if (i > 0) { setI(i - 1); setShowReact(false); setShowViews(false); } };
  useEffect(() => {
    if (!it) return undefined;
    if (!mine) { SEEN.add(it.id); ChatStore.markViewed(it.id, me).catch(() => {}); }
    const t = setTimeout(next, it.media && it.media.data ? 6000 : 5000);
    return () => clearTimeout(t);
  }, [i, it && it.id]);
  useEffect(() => (it && mine ? ChatStore.listViews(it.id, setViews, () => {}) : undefined), [it && it.id]);
  if (!it) return null;
  const react = async (e) => {
    setShowReact(false);
    try { await ChatStore.reactStatus(it.id, me, e); setNote('Sent ' + e); }
    catch (err) { setNote('Could not send the reaction yet.'); }
    setTimeout(() => setNote(''), 1800);
  };
  const hasImg = it.media && it.media.data;
  return (
    <Portal><View style={{ position: 'fixed', left: 0, right: 0, top: 0, bottom: 0, zIndex: 100, backgroundColor: '#0d1424', alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 560, backgroundImage: hasImg ? 'none' : NAVY, justifyContent: 'center' }}>
        {hasImg && <Image source={{ uri: `data:${it.media.mime};base64,${it.media.data}` }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} resizeMode="contain" />}
        {!hasImg && <RNText style={{ color: '#fff', fontSize: 26, fontWeight: '700', textAlign: 'center', padding: 28 }}>{containsProfanity(it.text) ? 'Message hidden: bad language' : it.text}</RNText>}
        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '35%' }}><Pressable style={{ flex: 1 }} onPress={prev} /></View>
        <View style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '65%' }}><Pressable style={{ flex: 1 }} onPress={next} /></View>
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: 0, padding: 12, paddingTop: 16 }}>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {items.map((x, k) => (
              <View key={x.id} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' }}>
                <View key={k === i ? 'a' + i : 'b' + k} style={[{ height: 3, backgroundColor: '#fff', width: k < i ? '100%' : '0%' }, k === i && { animationName: 'sgBar', animationDuration: (hasImg ? 6 : 5) + 's', animationTimingFunction: 'linear', animationFillMode: 'forwards' }]} />
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }}>
            <Avatar uid={it.uid} name={it.name} size={38} />
            <View style={{ flex: 1 }}>
              <RNText style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>{mine ? 'My status' : it.name}</RNText>
              <RNText style={{ color: 'rgba(255,255,255,0.75)', fontSize: 12 }}>{agoText(it.createdAt)}</RNText>
            </View>
            <Pressable onPress={onClose} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}><RNText style={{ color: '#fff', fontSize: 20 }}>✕</RNText></Pressable>
          </View>
        </View>
        {hasImg && !!it.text && it.text !== '📷' && <RNText style={{ position: 'absolute', left: 16, right: 16, bottom: 110, color: '#fff', fontSize: 17, textAlign: 'center', textShadow: '0 1px 6px rgba(0,0,0,.7)' }}>{containsProfanity(it.text) ? 'Message hidden: bad language' : it.text}</RNText>}
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 26, alignItems: 'center', gap: 10 }}>
          {!!note && <RNText style={{ color: '#fff', backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, overflow: 'hidden' }}>{note}</RNText>}
          {showReact && <View style={{ flexDirection: 'row', gap: 6, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 26, padding: 8 }}>
            {STORY_REACTS.map((e) => <Pressable key={e} onPress={() => react(e)} style={{ padding: 6 }}><RNText style={{ fontSize: 26 }}>{e}</RNText></Pressable>)}
          </View>}
          {showViews && mine && <View style={{ width: '100%', maxHeight: 260, backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 22, padding: 14 }}>
            <RNText style={{ color: '#14213D', fontWeight: '800', fontSize: 16, marginBottom: 6 }}>Viewed by {views.length}</RNText>
            <ScrollView>{views.length === 0 ? <RNText style={{ color: '#6B778C' }}>No views yet.</RNText> : views.map((v) => (
              <View key={v.uid} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
                <Avatar uid={v.uid} name={v.name} size={34} />
                <RNText style={{ color: '#14213D', flex: 1, fontSize: 15 }}>{v.name}</RNText>
                {!!v.reaction && <RNText style={{ fontSize: 22 }}>{v.reaction}</RNText>}
              </View>))}</ScrollView>
          </View>}
          {mine
            ? <Pressable onPress={() => setShowViews((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 22, paddingVertical: 10, paddingHorizontal: 18 }}><RNText style={{ color: '#fff', fontWeight: '700' }}>👁 {views.length} {views.length === 1 ? 'view' : 'views'}</RNText></Pressable>
            : <Pressable onPress={() => setShowReact((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 22, paddingVertical: 10, paddingHorizontal: 18 }}><RNText style={{ color: '#fff', fontWeight: '700' }}>❤️ React</RNText></Pressable>}
        </View>
      </View>
    </View></Portal>
  );
}

function RingAvatar({ name, uid, unseen, size = 56, plus }) {
  return (
    <View style={{ width: size + 12, height: size + 12, borderRadius: (size + 12) * 0.36, alignItems: 'center', justifyContent: 'center', ...(WEB ? { backgroundImage: unseen ? GR() : 'none', backgroundColor: unseen ? undefined : T.ring } : null) }}>
      <View style={{ padding: 3, borderRadius: (size + 6) * 0.36, backgroundColor: T.bg }}><Avatar uid={uid} name={name} size={size} noPress /></View>
      {plus && <View style={{ position: 'absolute', right: 0, bottom: 0, width: 24, height: 24, borderRadius: 12, backgroundColor: T.accent, borderWidth: 2, borderColor: T.bg, alignItems: 'center', justifyContent: 'center' }}><RNText style={{ color: '#fff', fontWeight: '800', lineHeight: 18 }}>+</RNText></View>}
    </View>
  );
}

function StatusSection({ me, chats }) {
  const [list, setList] = useState([]);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const [compose, setCompose] = useState(false);
  const [view, setView] = useState(null);
  const seen = useSeen(me.uid);
  useEffect(() => ChatStore.listStatuses(me.uid, setList, () => setMsg('No connection to the chat server.')), [me.uid]);
  const post = async () => {
    setMsg('');
    const t = text.trim();
    if (!t) return;
    if (containsProfanity(t)) { setMsg('Not posted: bad language is not allowed here.'); return; }
    try { await ChatStore.postStatus(me, t, friendsOf(me, chats).map((f) => f.uid)); setText(''); setCompose(false); }
    catch (e) { setMsg('Not posted. Check the internet.'); }
  };
  const postPhoto = async () => {
    setMsg('');
    try {
      const f = await pickWeb('image/*'); if (!f) return;
      const cap = text.trim();
      if (cap && containsProfanity(cap)) { setMsg('Not posted: bad language is not allowed here.'); return; }
      const b = await shrinkImage(f, 720, 0.5);
      if (b.length > 300000) { setMsg('Photo is too big. Pick a smaller one.'); return; }
      await ChatStore.postStatus(me, cap || '📷', friendsOf(me, chats).map((x) => x.uid), { kind: 'image', mime: 'image/jpeg', data: b });
      setText(''); setCompose(false);
    } catch (e) { setMsg('Not posted. Try again.'); }
  };
  const asc = (a, b) => a.createdAt.toMillis() - b.createdAt.toMillis();
  const mineItems = list.filter((x) => x.uid === me.uid).sort(asc);
  const groups = {};
  list.filter((x) => x.uid !== me.uid).forEach((x) => { (groups[x.uid] = groups[x.uid] || []).push(x); });
  const people = Object.keys(groups).map((u) => { const arr = groups[u].sort(asc); return { uid: u, name: arr[0].name, items: arr, unseen: arr.some((x) => !seen.has(x.id)), last: arr[arr.length - 1].createdAt }; })
    .sort((a, b) => (b.unseen - a.unseen) || (b.last.toMillis() - a.last.toMillis()));
  return (
    <ScrollView contentContainerStyle={{ gap: 6, paddingBottom: 110 }}>
      {!!view && <StoryViewer me={me} items={view.items} startAt={view.start || 0} onClose={() => setView(null)} />}
      <Pressable onPress={() => (mineItems.length ? setView({ items: mineItems, start: mineItems.length - 1 }) : setCompose(true))} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 8 }}>
        <RingAvatar uid={me.uid} name={me.name} unseen={mineItems.length > 0} plus />
        <View style={{ flex: 1 }}>
          <RNText style={{ color: T.text, fontSize: 17, fontWeight: '800' }}>My status</RNText>
          <RNText style={{ color: T.sub, fontSize: 14 }}>{mineItems.length ? 'Tap to view. ' + mineItems.length + ' active' : 'Tap to add. Disappears in 24h'}</RNText>
        </View>
        <Btn small kind="ghost" title={compose ? 'Close' : 'Add'} onPress={() => setCompose((v) => !v)} />
      </Pressable>
      {compose && <Glass><View style={{ gap: 8 }}>
        <Field value={text} onChangeText={setText} placeholder="Write a status or a caption" maxLength={300} />
        {!!msg && <Text style={s.err}>{msg}</Text>}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn small title="Post status" onPress={post} />
          {WEB && <Btn small kind="ghost" title="Post a photo" onPress={postPhoto} />}
        </View>
        <Text style={s.sub}>Disappears after 24 hours. Your accepted friends and your parent can see it.</Text>
      </View></Glass>}
      {!compose && !!msg && <Text style={s.err}>{msg}</Text>}
      <RNText style={{ color: T.sub, fontSize: 13, fontWeight: '700', letterSpacing: 1, marginTop: 10, marginLeft: 8 }}>RECENT UPDATES</RNText>
      {people.length === 0 && <Text style={s.sub}>No status from friends in the last 24 hours.</Text>}
      {people.map((p) => {
        const firstUnseen = Math.max(0, p.items.findIndex((x) => !seen.has(x.id)));
        return (
          <Pressable key={p.uid} onPress={() => setView({ items: p.items, start: p.unseen ? firstUnseen : 0 })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 8 }}>
            <RingAvatar uid={p.uid} name={p.name} unseen={p.unseen} />
            <View style={{ flex: 1 }}>
              <RNText style={{ color: T.text, fontSize: 17, fontWeight: '800' }}>{p.name}</RNText>
              <RNText style={{ color: T.sub, fontSize: 14 }}>{agoText(p.last)}</RNText>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function Monitor({ me, onBack, onOpen }) {
  const [kids, setKids] = useState([]);
  const [chats, setChats] = useState([]);
  const [groups, setGroups] = useState([]);
  const [stats, setStats] = useState([]);
  useEffect(() => ChatStore.listWatchedGroups(me.uid, setGroups, () => {}), [me.uid]);
  useEffect(() => ChatStore.listWatchedStatuses(me.uid, setStats, () => {}), [me.uid]);
  useEffect(() => ChatStore.listChildren(me.uid, setKids, () => {}), [me.uid]);
  useEffect(() => ChatStore.listWatchedChats(me.uid, setChats, () => {}), [me.uid]);
  return (
    <View style={[s.page, { flex: 1 }]}>
      <View style={s.row}><RoundBtn icon="back" onPress={onBack} /></View>
      <Text style={s.h1}>Monitor</Text>
      <Text style={[s.sub, { marginVertical: 6 }]}>Children linked to you: {kids.length ? kids.map((k) => '@' + k.username).join(', ') : 'none yet'}</Text>
      <FlatList data={[...groups.map((g) => ({ ...g, isGroup: true })), ...chats]} keyExtractor={(c) => (c.isGroup ? 'g' : 'c') + c.id} contentContainerStyle={{ gap: 0, paddingBottom: 110 }}
        ListFooterComponent={stats.length ? <Glass><View style={{ gap: 4 }}><Text style={s.h2}>Status posts (24h)</Text>{stats.map((x) => <Text key={x.id} style={s.sub}>{x.name}: {x.text}</Text>)}</View></Glass> : null}
        ListEmptyComponent={<Text style={s.sub}>No chats from your children yet.</Text>}
        renderItem={({ item }) => {
          const title = item.isGroup ? '👥 ' + item.name : item.participants.map((p) => (item.users && item.users[p] ? '@' + item.users[p] : '?')).join(' ↔ ');
          return (
            <Pressable onPress={() => onOpen({ id: item.id, title, kind: item.isGroup ? 'group' : undefined })}>
              <Glass><View><Text style={s.h2}>{title}</Text><Text style={s.sub} numberOfLines={1}>{item.last || ' '}</Text></View></Glass>
            </Pressable>
          );
        }} />
    </View>
  );
}

const EMOJIS = ['😀', '😂', '😍', '🥰', '😎', '🤔', '😢', '😡', '👍', '👎', '🙏', '👏', '🎉', '❤️', '🔥', '✅', '😮', '🤝', '😴', '🥳', '💯', '🙌', '😅', '🤗'];
const REACTS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
const dayLabel = (ts) => {
  const d = ts && ts.toDate ? ts.toDate() : new Date(); const same = (x, y) => x.toDateString() === y.toDateString();
  return same(d, new Date()) ? 'Today' : same(d, new Date(Date.now() - 864e5)) ? 'Yesterday' : d.toLocaleDateString();
};
const preview = (m) => (m.kind === 'sticker' ? '🌟 Sticker' : m.kind === 'image' ? '📷 Photo' : m.kind === 'audio' ? '🎤 Voice note' : m.kind === 'file' ? '📄 ' + (m.fileName || 'File') : m.text || '');

function Bubble({ item, me, readOnly, onReply, onMenu, openFile }) {
  const mine = item.from === me.uid && !readOnly;
  const a = useRef(new Animated.Value(0)).current;
  const x = useRef(new Animated.Value(0)).current;
  const cb = useRef(); cb.current = () => onReply(item);
  useEffect(() => { Animated.spring(a, { toValue: 1, friction: 7, tension: 90, useNativeDriver: true }).start(); }, []);
  const back = () => Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dx > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderMove: (_, g) => x.setValue(Math.max(0, Math.min(70, g.dx))),
    onPanResponderRelease: (_, g) => { if (g.dx > 55) cb.current(); back(); },
    onPanResponderTerminate: back,
  })).current;
  const rx = item.reactions ? Object.values(item.reactions) : [];
  const col = mine ? (WEB ? T.text : T.bOutText) : T.text;
  const bad = !item.deleted && item.kind !== 'image' && item.kind !== 'file' && item.kind !== 'sticker' && containsProfanity(item.text || '');
  return (
    <Animated.View {...(readOnly ? {} : pan.panHandlers)} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%', marginBottom: rx.length ? 12 : 0, opacity: a, transform: [{ translateX: x }, { scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }}>
      <Pressable onLongPress={() => !readOnly && !item.deleted && !bad && onMenu(item)} delayLongPress={250} style={[s.bubble, mine ? s.bOut : s.bIn]}>
        {!mine && !!item.name && <RNText style={{ color: T.accent, fontSize: 12.5, fontWeight: '700', marginBottom: 2 }}>{item.name}</RNText>}
        {!!item.replyTo && !item.deleted && !bad && (
          <View style={{ borderLeftWidth: 4, borderLeftColor: T.accent, backgroundColor: 'rgba(0,0,0,0.12)', borderRadius: 6, padding: 6, marginBottom: 4 }}>
            <RNText style={{ color: T.accent, fontSize: 12, fontWeight: '700' }}>{item.replyTo.name}</RNText>
            <RNText numberOfLines={2} style={{ color: col, opacity: 0.8, fontSize: 13 }}>{item.replyTo.text}</RNText>
          </View>
        )}
        {item.deleted || bad ? <Text style={{ color: T.sub, fontStyle: 'italic', fontSize: 15 }}>{bad && !item.deleted ? '🚫 Deleted: bad language' : '🚫 This message was deleted'}</Text>
          : item.kind === 'sticker' ? (STICKERS[item.sticker] ? <Sticker id={item.sticker} size={96} /> : <Image source={{ uri: `data:image/jpeg;base64,${item.data}` }} style={{ width: 130, height: 130, borderRadius: 8 }} resizeMode="contain" />)
          : item.kind === 'image' ? <Image source={{ uri: `data:${item.mime};base64,${item.data}` }} style={{ width: 220, height: 220, borderRadius: 8 }} resizeMode="cover" />
          : item.kind === 'audio' ? (WEB ? React.createElement('audio', { controls: true, src: `data:${item.mime};base64,${item.data}`, style: { width: 210, height: 40 } }) : <RNText style={[s.bubbleText, { color: col }]}>🎤 Voice note</RNText>)
          : item.kind === 'file' ? <Pressable onPress={() => openFile(item)}><RNText style={[s.bubbleText, { color: col }]}>📄 {item.fileName}</RNText></Pressable>
          : <Text style={[s.bubbleText, { color: col }]}>{containsProfanity(item.text || '') ? 'Message hidden: bad language' : item.text}</Text>}
        {item.kind !== 'image' && item.kind !== 'file' && item.kind !== 'audio' && item.kind !== 'sticker' && !item.deleted && <LinkVerdict text={item.text} mine={mine} />}
        <View style={{ flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center', gap: 3, marginTop: 2 }}>
          <RNText style={{ color: T.sub, fontSize: 11 }}>{hhmm(item.createdAt)}</RNText>
          {mine && <RNText style={{ color: T.sub, fontSize: 12, fontWeight: '700' }}>{item.createdAt ? '✓✓' : '✓'}</RNText>}
        </View>
      </Pressable>
      {rx.length > 0 && <View style={{ position: 'absolute', bottom: -12, [mine ? 'right' : 'left']: 8, backgroundColor: T.glass, borderRadius: 12, paddingHorizontal: 6, paddingVertical: 1, borderWidth: 1, borderColor: T.sep }}><RNText style={{ fontSize: 13 }}>{[...new Set(rx)].join('')}{rx.length > 1 ? ' ' + rx.length : ''}</RNText></View>}
    </Animated.View>
  );
}

// ---------- SafeGuard AI: a chat with the assistant ----------
const AI_NAME = 'SafeGuard AI';
const readTextFile = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result || '')); r.onerror = rej; r.readAsText(file); });
const clock = (ms) => { const d = new Date(ms || Date.now()); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

function AiRoom({ me, onBack }) {
  const storeKey = 'sg_ai_' + me.uid;
  const [msgs, setMsgs] = useState([]);
  const [ready, setReady] = useState(false);
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [imgOn, setImgOn] = useState(false);
  const [imgSheet, setImgSheet] = useState(false);
  const [imgMode, setImgMode] = useState('gen');
  const [imgSrc, setImgSrc] = useState(null);
  const [imgText, setImgText] = useState('');
  const [imgBusy, setImgBusy] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [memeSheet, setMemeSheet] = useState(false);
  const [memeText, setMemeText] = useState('');
  const [memeBusy, setMemeBusy] = useState(false);
  // Model picker: only providers the server says it has a free key for are offered.
  const [models, setModels] = useState([{ id: 'gemini', label: 'Gemini Flash', note: 'Google · free' }]);
  const [prov, setProv] = useState('gemini');
  const [provOpen, setProvOpen] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem('sg_ai_provider').then((v) => { if (v) setProv(v); }).catch(() => {});
    ChatStore.getIdToken().then((idToken) => fetch('/api/ai/choices', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) })).then((r) => r.json()).then((j) => {
      if (j && Array.isArray(j.models) && j.models.length) {
        setModels(j.models);
        setProv((cur) => (j.models.some((m) => m.id === cur) ? cur : (j.default || 'gemini')));
      }
    }).catch(() => {});
  }, []);
  const pickProv = (id) => { setProv(id); setProvOpen(false); AsyncStorage.setItem('sg_ai_provider', id).catch(() => {}); };
  const provLabel = (models.find((m) => m.id === prov) || models[0] || {}).label || 'Gemini';
  const ref = useRef(null);
  useEffect(() => { fetch('/api/ai/status').then((r) => r.json()).then((j) => setImgOn(!!(j && j.images))).catch(() => {}); }, []);
  useEffect(() => { AsyncStorage.getItem(storeKey).then((v) => { try { setMsgs(v ? JSON.parse(v) : []); } catch (e) { setMsgs([]); } }).catch(() => {}).then(() => setReady(true)); }, [storeKey]);
  useEffect(() => {
    if (!ready) return;
    const keep = 2; let seen = 0;
    const slim = msgs.slice().reverse().map((m) => {
      if (!m.image) return m;
      seen++;
      return seen <= keep ? m : { ...m, image: null, text: (m.text || '') + ' [picture]' };
    }).reverse();
    AsyncStorage.setItem(storeKey, JSON.stringify(slim.slice(-60))).catch(() => {});
  }, [msgs, ready, storeKey]);
  useEffect(() => { setTimeout(() => ref.current && ref.current.scrollToEnd({ animated: true }), 90); }, [msgs.length, busy]);

  const addFiles = async () => {
    setNote('');
    try {
      const f = await pickWeb('*/*');
      if (!f) return;
      if (/\.zip$/i.test(f.name || '') || f.type === 'application/zip') {
        const list = await unzipText(new Uint8Array(await f.arrayBuffer()));
        if (!list.length) { setNote('That zip has no text files inside.'); return; }
        setFiles((cur) => cur.concat(list).slice(0, 10));
        return;
      }
      if ((f.size || 0) > 300000) { setNote('Text files up to about 300 KB. Bigger things: send a zip with just the parts you need.'); return; }
      const t = await readTextFile(f);
      setFiles((cur) => cur.concat([{ name: f.name || 'file.txt', text: t }]).slice(0, 10));
    } catch (e) { setNote('Could not read that file.'); }
  };

  const addPhoto = async () => {
    setNote('');
    try {
      let dataUrl = null;
      if (WEB) {
        const f = await pickWeb('image/*');
        if (!f) return;
        if ((f.size || 0) > 8 * 1024 * 1024) { setNote(tr('Photo up to 8 MB.')); return; }
        dataUrl = await photoForAI(f);
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm || !perm.granted) { setNote(tr('Allow photos to use this.')); return; }
        const res = await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.7, mediaTypes: ImagePicker.MediaTypeOptions.Images });
        if (!res || res.canceled || !res.assets || !res.assets[0]) return;
        const a = res.assets[0];
        dataUrl = 'data:' + (a.mimeType || 'image/jpeg') + ';base64,' + (a.base64 || '');
      }
      setPhoto(dataUrl);
    } catch (e) { setNote(tr('Could not read that photo.')); }
  };

  const send = async () => {
    const v = text.trim();
    if (busy || (!v && !files.length && !photo)) return;
    setNote('');
    const shot = photo;
    const mine = { id: 'u' + Date.now(), role: 'user', text: v || (shot ? tr('What is in this photo?') : '(file)'), at: Date.now(), files: files.map((f) => f.name), image: shot || null };
    const next = msgs.concat([mine]);
    const attached = files;
    setMsgs(next); setText(''); setFiles([]); setPhoto(null); setBusy(true);
    try {
      const idToken = await ChatStore.getIdToken();
      // undo: put the look back the way it was before the last change
      if (!attached.length && !shot && /^(رجّع|ارجع|undo|revert)$/i.test(v)) {
        let back = null;
        try { back = await ChatStore.undoDesign(me.uid); } catch (e) { back = null; }
        setMsgs((cur) => cur.concat([{ id: 'a' + Date.now(), role: 'model', text: back ? L2('تم، رجّعت الشكل اللي قبله.', 'Done, the look is back to how it was.') : L2('مفيش تغيير أرجع منه.', 'There is no change to undo.'), at: Date.now() }]));
        setBusy(false);
        return;
      }
      // a design request: the server decides, and only the owner's verified uid may change anything
      if (!attached.length && !shot && /(خلي|خلّي|غيّر|غير|لون|ألوان|خط|خلفية|شكل|ديزاين|design|theme|colour|color|background|font)/i.test(v)) {
        const dr = await fetch('/api/ai/design', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken, text: v }) });
        const dj = await dr.json().catch(() => ({}));
        if (dr.status === 403) {
          setMsgs((cur) => cur.concat([{ id: 'a' + Date.now(), role: 'model', text: L2('الوصول مرفوض، ده مش مسموح.', 'Access denied, that is not allowed.'), at: Date.now() }]));
          setBusy(false);
          return;
        }
        if (dj && dj.design && dj.patch) {
          let saved = false;
          try { await ChatStore.saveDesign(me.uid, dj.patch); saved = true; } catch (e) { saved = false; }
          const said = saved ? (dj.said || L2('تم. لو مش عاجبك اكتب «رجّع».', 'Done. Type رجّع to undo.')) : L2('مقدرتش أحفظ التغيير. جرب تاني.', 'Could not save that change. Try again.');
          setMsgs((cur) => cur.concat([{ id: 'a' + Date.now(), role: 'model', text: said, at: Date.now() }]));
          setBusy(false);
          return;
        }
      }
      const r = await fetch('/api/ai/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken, messages: next.slice(-20).map((m) => ({ role: m.role, text: m.text })), files: attached, image: shot || '', provider: prov }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 503) setNote('The AI is not switched on yet. It needs a free key on the server.');
      else if (r.status === 429) setNote("The AI reached today's limit. Try again tomorrow.");
      else if (r.status === 401) setNote('Sign in again to use the AI.');
      else if (r.status === 413) setNote('That is too much for one message. Send a smaller photo, less text, or a smaller zip.');
      else if (!r.ok || !j.answer) setNote('The AI did not answer. Try again.');
      else {
        // the AI may end its reply with [[sticker:id]]; the app draws our own sticker for it
        const raw = String(j.answer || '');
        const m = raw.match(/\[\[sticker:([a-z]+)\]\]/i);
        const sid = m && STICKERS[m[1].toLowerCase()] ? m[1].toLowerCase() : null;
        const clean = raw.replace(/\[\[sticker:[a-z]+\]\]/ig, '').trim();
        setMsgs((cur) => cur.concat([{ id: 'a' + Date.now(), role: 'model', text: clean, sticker: sid, at: Date.now() }]));
      }
    } catch (e) { setNote('No connection to the server.'); }
    setBusy(false);
  };

  const makeMeme = async () => {
    const topic = memeText.trim();
    if (memeBusy || !topic) return;
    setMemeBusy(true); setNote('');
    try {
      const idToken = await ChatStore.getIdToken();
      // the free model sometimes answers with junk; one quiet retry before telling the user it failed
      let r = null, j = {};
      for (let attempt = 0; attempt < 2; attempt++) {
        r = await fetch('/api/ai/meme', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken, text: topic }) });
        j = await r.json().catch(() => ({}));
        if (r.ok && j && j.caption) break;
        if (r.status === 401 || r.status === 429 || r.status === 503 || r.status === 400) break;
      }
      if (r.status === 429) setNote(L2('وصلنا حد الميمات النهاردة. جرب بكرة.', "That is today's meme limit. Try again tomorrow."));
      else if (!r.ok || !j.caption) setNote(L2('مقدرتش أعمل الميم. جرب تاني.', 'Could not make that meme. Try again.'));
      else if (containsProfanity(j.caption) || containsProfanity(j.caption2 || '')) setNote(L2('الكلام ده مش مسموح هنا.', 'That wording is not allowed here.'));
      else {
        setMsgs((cur) => cur.concat([{ id: 'a' + Date.now(), role: 'model', text: '', meme: { frame: j.frame, caption: j.caption, caption2: j.caption2 || '' }, at: Date.now() }]));
        setMemeSheet(false); setMemeText('');
      }
    } catch (e) { setNote(L2('مفيش اتصال بالسيرفر.', 'No connection to the server.')); }
    setMemeBusy(false);
  };

  const pickPhoto = async () => {
    setNote('');
    try {
      if (WEB) {
        const f = await pickWeb('image/*');
        if (!f) return;
        if ((f.size || 0) > 8 * 1024 * 1024) { setNote(tr('Photo up to 8 MB.')); return; }
        const b = await shrinkImage(f, 1024, 0.8);
        setImgSrc('data:image/jpeg;base64,' + b);
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm || !perm.granted) { setNote(tr('Allow photos to use this.')); return; }
        const res = await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.8, mediaTypes: ImagePicker.MediaTypeOptions.Images });
        if (!res || res.canceled || !res.assets || !res.assets[0]) return;
        const a = res.assets[0];
        setImgSrc('data:' + (a.mimeType || 'image/jpeg') + ';base64,' + (a.base64 || ''));
      }
    } catch (e) { setNote(tr('Could not read that photo.')); }
  };

  const makeImage = async () => {
    const p = imgText.trim();
    if (imgBusy || !p) return;
    if (imgMode !== 'gen' && !imgSrc) { setNote(tr('Pick a photo first.')); return; }
    setNote(''); setImgBusy(true);
    const caption = imgMode === 'gen' ? p : (imgMode === 'remove' ? tr('Remove something') + ': ' + p : tr('Edit a photo') + ': ' + p);
    setMsgs((cur) => cur.concat([{ id: 'u' + Date.now(), role: 'user', text: caption, at: Date.now(), image: imgMode === 'gen' ? null : imgSrc }]));
    try {
      const idToken = await ChatStore.getIdToken();
      const prompt = imgMode === 'remove' ? 'Remove this from the picture and fill the space naturally, keep everything else the same: ' + p : p;
      const r = await fetch('/api/ai/image', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken, mode: imgMode === 'gen' ? 'gen' : 'edit', prompt, image: imgMode === 'gen' ? '' : imgSrc }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 503) setNote(tr('Picture making is not switched on yet.'));
      else if (r.status === 429) setNote(tr('That is today\u2019s image limit. Try again tomorrow.'));
      else if (r.status === 400) setNote(j.answer || tr('That request is not allowed.'));
      else if (!r.ok || !j.image) setNote(j.answer || tr('Could not make that image. Try again.'));
      else {
        setMsgs((cur) => cur.concat([{ id: 'a' + Date.now(), role: 'model', text: j.text || tr('Here is your picture.'), image: j.image, at: Date.now() }]));
        setImgSheet(false); setImgText(''); setImgSrc(null);
      }
    } catch (e) { setNote(tr('No connection to the server.')); }
    setImgBusy(false);
  };

  const saveReply = (m) => {
    if (WEB) { try { const a = document.createElement('a'); a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(m.text); a.download = 'safeguard-ai.txt'; a.click(); setNote('Saved as safeguard-ai.txt'); } catch (e) { setNote('Could not save.'); } }
    else { Clipboard.setStringAsync(m.text).then(() => setNote('Copied.')).catch(() => setNote('Could not copy.')); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ backgroundColor: WEB ? 'transparent' : T.head, paddingTop: SAFE_TOP + (WEB ? 14 : 8), paddingBottom: 8, paddingHorizontal: WEB ? 16 : 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {WEB ? <Pressable onPress={onBack} style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border2, alignItems: 'center', justifyContent: 'center' }}><Icon name="back" size={22} color={T.text} /></Pressable>
          : <Pressable onPress={onBack} style={{ padding: 6 }}><Icon name="back" size={24} color={T.headText} /></Pressable>}
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: T.fab, alignItems: 'center', justifyContent: 'center', ...(WEB ? { backgroundImage: GR() } : null) }}><RNText style={{ fontSize: 20 }}>{aiEmoji()}</RNText></View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <RNText style={{ color: T.headText, fontSize: 17, fontWeight: '600' }}>{aiName()}</RNText>
            <Verified />
          </View>
          <RNText style={{ color: T.headText, opacity: 0.7, fontSize: 12 }}>Family helper, safety checks and files</RNText>
        </View>
        {models.length > 1 && (
          <Pressable onPress={() => setProvOpen((v) => !v)} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border2 }}>
            <RNText style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{provLabel} ▾</RNText>
          </Pressable>
        )}
      </View>
      {provOpen && (
        <View style={{ marginHorizontal: 10, marginTop: 6, padding: 10, borderRadius: 14, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border2, gap: 6 }}>
          <RNText style={{ color: T.sub, fontSize: 12 }}>{L2('اختار الموديل', 'Choose the model')}</RNText>
          {models.map((m) => (
            <Pressable key={m.id} onPress={() => pickProv(m.id)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, backgroundColor: prov === m.id ? T.fill : 'transparent' }}>
              <RNText style={{ color: T.text, fontSize: 14, fontWeight: prov === m.id ? '800' : '600' }}>{m.label}</RNText>
              <RNText style={{ color: T.sub, fontSize: 11 }}>{m.note || ''}{prov === m.id ? ' ✓' : ''}</RNText>
            </Pressable>
          ))}
          <RNText style={{ color: T.sub, fontSize: 11 }}>{L2('الصور بتتراجع بموديل Gemini.', 'Photos are always read by Gemini.')}</RNText>
        </View>
      )}
      <FlatList ref={ref} style={{ flex: 1 }} data={msgs} keyExtractor={(m) => m.id} contentContainerStyle={{ padding: 12, gap: 4 }}
        ListEmptyComponent={<View style={{ padding: 18, gap: 6 }}>
          <RNText style={{ color: T.text, fontSize: 17, fontWeight: '700' }}>Ask me anything</RNText>
          <Text style={s.sub}>Code, files, or a message that looked strange. Send a .txt, .html, .json or a whole .zip and I read what is inside.</Text>
        </View>}
        renderItem={({ item }) => (
          <Pressable onLongPress={() => item.role === 'model' && saveReply(item)} delayLongPress={300} style={{ alignSelf: item.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '88%', marginBottom: 6 }}>
            <View style={{ backgroundColor: item.role === 'user' ? T.bOutBg : T.bubbleIn, borderRadius: 14, padding: 10 }}>
              {!!item.image && <Image source={{ uri: item.image }} style={{ width: 220, height: 220, borderRadius: 12, marginBottom: 6, backgroundColor: T.fill }} resizeMode="cover" />}
              {!!item.meme && <View style={{ marginBottom: 6 }}><Meme frame={item.meme.frame} caption={item.meme.caption} caption2={item.meme.caption2} width={260} /></View>}
              {!!item.sticker && STICKERS[item.sticker] && <View style={{ alignItems: 'center', marginBottom: 6 }}>
                <Sticker id={item.sticker} size={104} />
                <RNText style={{ color: T.sub, fontSize: 12, marginTop: 2 }}>{STICKERS[item.sticker].label}</RNText>
              </View>}
              <RNText selectable style={{ color: item.role === 'user' ? T.bOutText : T.text, fontSize: 15, lineHeight: 21 }}>{item.text}</RNText>
              <RNText style={{ color: T.sub, fontSize: 11, marginTop: 3, alignSelf: 'flex-end' }}>{clock(item.at)}</RNText>
            </View>
            {!!(item.files && item.files.length) && <RNText style={{ color: T.sub, fontSize: 11, marginTop: 3 }}>📎 {item.files.join(', ')}</RNText>}
          </Pressable>
        )} />
      {!!note && <Text style={[s.err, { paddingHorizontal: 12 }]}>{note}</Text>}
      {!!photo && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 4 }}>
        <Image source={{ uri: photo }} style={{ width: 54, height: 54, borderRadius: 10 }} />
        <Pressable onPress={() => setPhoto(null)} style={{ backgroundColor: T.fill, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5 }}><RNText style={{ color: T.text, fontSize: 12 }}>✕</RNText></Pressable>
      </View>}
      {!!files.length && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 10, paddingBottom: 4 }}>
        {files.map((f, i) => <Pressable key={f.name + i} onPress={() => setFiles((cur) => cur.filter((x, j) => j !== i))} style={{ backgroundColor: T.fill, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5 }}><RNText style={{ color: T.text, fontSize: 12 }}>📄 {f.name} ✕</RNText></Pressable>)}
      </View>}
      {busy && <RNText style={{ color: T.sub, fontSize: 12, paddingHorizontal: 14, paddingBottom: 4 }}>{tr('SafeGuard AI is writing…')}</RNText>}
      {imgBusy && <RNText style={{ color: T.sub, fontSize: 12, paddingHorizontal: 14, paddingBottom: 4 }}>{tr('Making the picture…')}</RNText>}
      {!!imgSheet && (
        <View style={{ margin: 10, marginBottom: 2, padding: 12, borderRadius: 16, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border2, gap: 8 }}>
          <Text style={{ color: T.text, fontSize: 15, fontWeight: '700' }}>{tr('Make a picture')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[['gen', 'New picture'], ['edit', 'Edit a photo'], ['remove', 'Remove something']].map(([k, label]) => (
              <Pressable key={k} onPress={() => setImgMode(k)} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, backgroundColor: imgMode === k ? T.accent : T.fill }}>
                <RNText style={{ color: imgMode === k ? '#fff' : T.text, fontSize: 13, fontWeight: '600' }}>{tr(label)}</RNText>
              </Pressable>
            ))}
          </View>
          {imgMode !== 'gen' && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Btn small kind="ghost" title={tr('Choose photo')} onPress={pickPhoto} />
              {!!imgSrc && <Image source={{ uri: imgSrc }} style={{ width: 54, height: 54, borderRadius: 10 }} />}
            </View>
          )}
          <TextInput value={imgText} onChangeText={setImgText} placeholder={tr('Describe it')} placeholderTextColor={T.ph} style={[s.input, WEB && { outlineStyle: 'none' }]} />
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
            <Btn small kind="ghost" title={tr('Cancel')} onPress={() => { setImgSheet(false); setImgText(''); setImgSrc(null); }} />
            <Btn small title={tr('Create')} onPress={makeImage} disabled={imgBusy} />
          </View>
        </View>
      )}
      {!!memeSheet && (
        <View style={{ margin: 10, marginBottom: 2, padding: 12, borderRadius: 16, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border2, gap: 8 }}>
          <Text style={{ color: T.text, fontSize: 15, fontWeight: '700' }}>{L2('اعمل ميم', 'Make a meme')}</Text>
          <TextInput value={memeText} onChangeText={setMemeText} placeholder={L2('اكتب الموضوع، مثلاً: الواجب', 'Say the topic, e.g. homework')} placeholderTextColor={T.ph} style={[s.input, WEB && { outlineStyle: 'none' }]} />
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
            <Btn small kind="ghost" title={L2('إلغاء', 'Cancel')} onPress={() => { setMemeSheet(false); setMemeText(''); }} />
            <Btn small title={L2('اعملها', 'Make it')} onPress={makeMeme} disabled={memeBusy} />
          </View>
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6, paddingBottom: 10 }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: T.bubbleIn, borderRadius: WEB ? 22 : 26, paddingHorizontal: 8, minHeight: 46 }}>
          <TextInput style={[s.input, { flex: 1, minWidth: 0 }, WEB && { outlineStyle: 'none', outlineWidth: 0, backgroundColor: 'transparent', borderWidth: 0 }]} value={text} onChangeText={setText} placeholder={tr('Ask ' + aiName())} placeholderTextColor={T.ph} onSubmitEditing={() => send()} />
          <Pressable onPress={() => { setMemeSheet((v) => !v); setNote(''); }} style={{ padding: 8 }}><RNText style={{ fontSize: 17 }}>😄</RNText></Pressable>
          <Pressable onPress={addPhoto} style={{ padding: 8 }}><RNText style={{ fontSize: 17 }}>📷</RNText></Pressable>
          {!!imgOn && <Pressable onPress={() => { setImgSheet((v) => !v); setNote(''); }} style={{ padding: 8 }}><RNText style={{ fontSize: 18 }}>🖼️</RNText></Pressable>}
          <Pressable onPress={addFiles} style={{ padding: 8 }}><Icon name="clip" size={21} color={T.sub} sw={2} /></Pressable>
        </View>
        <Pressable onPress={send} style={{ width: 46, height: 46, borderRadius: WEB ? 16 : 23, backgroundColor: T.fab, ...(WEB ? { backgroundImage: GR() } : null), alignItems: 'center', justifyContent: 'center' }}><Icon name="send" size={22} color="#fff" sw={2} /></Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

// ---- Link shield verdicts: the AI looks at the link inside a message and says whether it is safe.
// Only the link is sent to the server; nothing else from the chat leaves the phone. Cached per device.
const LINK_VCACHE_KEY = 'sg_link_verdicts';
let LINK_VCACHE = null;
async function linkVerdict(url, idToken) {
  if (!LINK_VCACHE) { try { LINK_VCACHE = JSON.parse(await AsyncStorage.getItem(LINK_VCACHE_KEY)) || {}; } catch (e) { LINK_VCACHE = {}; } }
  if (LINK_VCACHE[url]) return LINK_VCACHE[url];
  try {
    const r = await fetch('/api/ai/link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken, url }) });
    if (!r.ok) return null;
    const j = await r.json();
    if (!j || !j.risk) return null;
    const keys = Object.keys(LINK_VCACHE);
    if (keys.length > 200) keys.slice(0, 50).forEach((k) => delete LINK_VCACHE[k]);
    LINK_VCACHE[url] = { risk: j.risk, why: j.why || '' };
    AsyncStorage.setItem(LINK_VCACHE_KEY, JSON.stringify(LINK_VCACHE)).catch(() => {});
    return LINK_VCACHE[url];
  } catch (e) { return null; }
}
const urlIn = (t) => (String(t || '').match(/https?:\/\/[^\s]+/i) || [])[0] || '';
function LinkVerdict({ text, mine }) {
  const u = urlIn(text);
  const [v, setV] = useState(null);
  useEffect(() => {
    if (!u) return;
    let dead = false;
    (async () => {
      let cached = null;
      if (!LINK_VCACHE) { try { LINK_VCACHE = JSON.parse(await AsyncStorage.getItem(LINK_VCACHE_KEY)) || {}; } catch (e) { LINK_VCACHE = {}; } }
      cached = LINK_VCACHE[u] || null;
      if (cached) { if (!dead) setV(cached); return; }
      const idToken = await ChatStore.getIdToken().catch(() => null);
      if (!idToken) return;
      const res = await linkVerdict(u, idToken);
      if (!dead && res) setV(res);
    })();
    return () => { dead = true; };
  }, [u]);
  if (!u) return null;
  const risk = v && v.risk;
  const col = risk === 'danger' ? '#D9433F' : risk === 'warn' ? '#C98A16' : '#1B8F5B';
  const icon = risk === 'danger' ? '⛔' : risk === 'warn' ? '⚠️' : '✓';
  const label = risk === 'danger' ? tr('This link is harmful') : risk === 'warn' ? tr('Not sure about this link') : risk === 'safe' ? tr('This link is safe') : tr('Checking…');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 9, backgroundColor: risk ? col + '22' : T.fill, alignSelf: 'flex-start' }}>
      <RNText style={{ color: col, fontSize: 11, fontWeight: '800' }}>{icon}</RNText>
      <RNText style={{ color: col, fontSize: 11.5, fontWeight: '700' }}>{label}</RNText>
      {!!(v && v.why) && <RNText numberOfLines={2} style={{ color: col, fontSize: 11, opacity: 0.9, maxWidth: 220, flexShrink: 1 }}>{'· ' + v.why}</RNText>}
    </View>
  );
}
function ChatRoom({ me, chat, readOnly, onBack }) {
  const badges = useBadges();
  const peerId = (chat.participants || []).find((u) => u !== me.uid) || (chat.participants || [])[0];
  const [msgs, setMsgs] = useState([]);
  const [msgsLoaded, setMsgsLoaded] = useState(false);
  const [attachSheet, setAttachSheet] = useState(false);
  const [text, setText] = useState('');
  const [draftReady, setDraftReady] = useState(false);
  const draftKey = 'sg_draft_' + chat.id;
  const [warn, setWarn] = useState('');
  const [linkWarn, setLinkWarn] = useState(null);
  const linkCache = useRef({});
  const [profView, setProfView] = useState(null);
  const swipe = useRef(null);
  const [status, setStatus] = useState('active');
  const [reply, setReply] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [emoji, setEmoji] = useState(false);
  const [stickerSheet, setStickerSheet] = useState(false);
  const [myStickers, setMyStickers] = useState([]);
  const [stickerBusy, setStickerBusy] = useState(false);
  const ref = useRef(null);
  const enter = useRef(new Animated.Value(0)).current;
  const sc = useRef(new Animated.Value(1)).current;
  const has = !!text.trim();
  const [wall, setWall] = useState('');
  const [wallOpen, setWallOpen] = useState(false);
  // Own stickers: kept on this device only, and every new photo passes the safety check first.
  const stkey = 'sg_mystickers_' + me.uid;
  useEffect(() => { AsyncStorage.getItem(stkey).then((v) => { try { setMyStickers(v ? JSON.parse(v) : []); } catch (e) { setMyStickers([]); } }).catch(() => {}); }, [me.uid]);
  const saveStickers = (list) => { setMyStickers(list); AsyncStorage.setItem(stkey, JSON.stringify(list)).catch(() => {}); };
  const wkey = 'sg_wall_' + chat.id;
  useEffect(() => { AsyncStorage.getItem(wkey).then((v) => v && setWall(v)).catch(() => {}); }, [chat.id]);
  const setWallpaper = (v) => { setWall(v); setWallOpen(false); if (v) AsyncStorage.setItem(wkey, v).catch(() => {}); else AsyncStorage.removeItem(wkey).catch(() => {}); };
  const pickWall = async () => {
    try { const f = await pickWeb('image/*'); if (!f) return; const b = await shrinkImage(f, 900, 0.55); setWallpaper('img:' + b); } catch (e) { setWarn('Could not read the photo.'); }
  };
  const wallStyle = !wall ? {} : wall.startsWith('img:') ? { backgroundImage: `linear-gradient(rgba(0,0,0,.35),rgba(0,0,0,.35)),url(data:image/jpeg;base64,${wall.slice(4)})`, backgroundSize: 'cover', backgroundPosition: 'center' } : { backgroundImage: wall };
  const [rec, setRec] = useState(0);
  const recRef = useRef(null);
  const stopRec = () => { if (recRef.current && recRef.current.state !== 'inactive') recRef.current.stop(); };
  const toggleRec = async () => {
    if (rec) { stopRec(); return; }
    try {
      if (typeof MediaRecorder === 'undefined') { setWarn('Voice notes are not supported in this browser.'); return; }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mt = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((t) => MediaRecorder.isTypeSupported(t)) || '';
      const mr = new MediaRecorder(stream, mt ? { mimeType: mt, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 });
      const chunks = []; const t0 = Date.now();
      mr.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
      mr.onstop = async () => {
        clearInterval(recRef.tick); stream.getTracks().forEach((t) => t.stop()); setRec(0);
        if (Date.now() - t0 < 700) return;
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        const b = await readB64(blob);
        if (b.length > MAX_FILE_B64) { setWarn('Voice note is too long. Keep it under about 1 minute.'); return; }
        push({ kind: 'audio', mime: (mr.mimeType || 'audio/webm').split(';')[0], data: b }, '🎤 Voice note');
      };
      recRef.current = mr; mr.start(); setRec(1);
      recRef.tick = setInterval(() => { const sec = Math.round((Date.now() - t0) / 1000); setRec(sec + 1); if (sec >= 90) stopRec(); }, 1000);
    } catch (e) { setWarn('Microphone is blocked. Allow it in the browser.'); }
  };
  const addSticker = async () => {
    if (stickerBusy) return;
    setStickerBusy(true); setWarn('');
    try {
      let b64 = null;
      let mime = 'image/jpeg';
      if (WEB) {
        const f = await pickWeb('image/*');
        if (!f) { setStickerBusy(false); return; }
        // Shrink it for a small sticker; if the canvas path fails on this browser, send the file as it is
        // (with its real type, or the checker rejects it).
        try { b64 = await shrinkImage(f, 320, 0.72); } catch (e) { b64 = await readB64(f); mime = (f && f.type) || 'image/png'; }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm || !perm.granted) { setWarn('Allow photos to add a sticker.'); setStickerBusy(false); return; }
        const res = await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.7, mediaTypes: ImagePicker.MediaTypeOptions.Images });
        if (!res || res.canceled || !res.assets || !res.assets[0]) { setStickerBusy(false); return; }
        b64 = res.assets[0].base64 || null;
      }
      if (!b64) { setWarn('Could not read that photo.'); setStickerBusy(false); return; }
      if (b64.length > 1800000) { setWarn('That photo is too big for a sticker. Pick a smaller one.'); setStickerBusy(false); return; }
      const idToken = await ChatStore.getIdToken();
      // the free model is sometimes busy; try once more before saying we could not check it
      let r = null, j = {};
      for (let attempt = 0; attempt < 2; attempt++) {
        r = await fetch('/api/ai/stickercheck', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken, image: 'data:' + mime + ';base64,' + b64 }) });
        j = await r.json().catch(() => ({}));
        if (typeof window !== 'undefined') window.__lastSticker = { status: r.status, body: j };
        if (r.ok || r.status === 401 || r.status === 413 || r.status === 429) break;
      }
      if (r.status === 429) setWarn('We have reached the sticker check limit for today. Try again tomorrow.');
      else if (r.status === 401) setWarn('Sign in again to add your own stickers.');
      else if (r.status === 413) setWarn('That photo is too big for a sticker. Pick a smaller one.');
      else if (r.status === 502 && j && j.busy) setWarn(L2('الموديل مشغول دلوقتي، جرّب تاني بعد دقيقة.', 'The checker is busy right now. Try again in a minute.'));
      else if (!r.ok) setWarn('Could not check that photo right now. Try again.');
      else if (!j.ok) setWarn(j.why || 'That photo is not suitable as a sticker.');
      else { saveStickers([{ id: String(Date.now()), b64, at: Date.now() }].concat(myStickers).slice(0, 12)); }
    } catch (e) { const why = String((e && (e.message || e.name || e.type)) || e || '').slice(0, 60); setWarn('Could not check that photo right now. Try again.' + (why ? ' (' + why + ')' : '')); }
    setStickerBusy(false);
  };
  const [schedOpen, setSchedOpen] = useState(false);
  const [schedAt, setSchedAt] = useState('');
  const [schedList, setSchedList] = useState([]);
  const skey = 'sg_sched_' + me.uid;
  const loadSched = () => AsyncStorage.getItem(skey).then((r) => setSchedList((r ? JSON.parse(r) : []).filter((x) => x.chatId === chat.id))).catch(() => {});
  useEffect(() => { loadSched(); const t = setInterval(loadSched, 10000); return () => clearInterval(t); }, [chat.id]);
  const addSched = async () => {
    const at = new Date(schedAt).getTime(); const v = text.trim();
    if (!v) { setWarn('Type the message first, then pick a time.'); return; }
    if (containsProfanity(v)) { setWarn('Not scheduled: bad language is not allowed here.'); return; }
    if (!at || at < Date.now() + 20000) { setWarn('Pick a time in the future.'); return; }
    const raw = await AsyncStorage.getItem(skey); const q = raw ? JSON.parse(raw) : [];
    let serverId = null;
    try {
      const r = await fetch('/api/schedule', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: await ChatStore.getIdToken(), chatId: chat.id, kind: chat.kind === 'group' ? 'group' : 'chat', text: v, at }) });
      const j = await r.json(); if (r.ok && j.id) serverId = j.id;
    } catch (e) { /* server unavailable: schedule on this device */ }
    q.push({ id: String(Date.now()), chatId: chat.id, kind: chat.kind, text: v, at, serverId });
    await AsyncStorage.setItem(skey, JSON.stringify(q));
    setText(''); setSchedOpen(false); setSchedAt(''); setWarn(''); loadSched();
  };
  const delSched = async (id) => { const cur = schedList.find((x) => x.id === id); if (cur && cur.serverId) { try { await fetch('/api/schedule/cancel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: await ChatStore.getIdToken(), id: cur.serverId }) }); } catch (e) { /* ignore */ } } const raw = await AsyncStorage.getItem(skey); const q = (raw ? JSON.parse(raw) : []).filter((x) => x.id !== id); await AsyncStorage.setItem(skey, JSON.stringify(q)); loadSched(); };
  const streak = (() => {
    if (chat.kind === 'group') return 0;
    const days = {};
    msgs.forEach((m) => { if (m.deleted || !m.createdAt || !m.createdAt.toDate) return; const d = m.createdAt.toDate(); const k = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); (days[k] = days[k] || {})[m.from] = 1; });
    const both = (d) => { const e = days[d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate()]; return !!e && Object.keys(e).length >= 2; };
    const d = new Date(); if (!both(d)) d.setDate(d.getDate() - 1);
    let n = 0; while (both(d)) { n++; d.setDate(d.getDate() - 1); }
    return n;
  })();
  useEffect(() => { Animated.spring(enter, { toValue: 1, friction: 9, tension: 70, useNativeDriver: true }).start(); }, []);
  useEffect(() => { sc.setValue(0.6); Animated.spring(sc, { toValue: 1, friction: 4, useNativeDriver: true }).start(); }, [has]);
  useEffect(() => { Notify.setActiveChat(chat.id); return () => Notify.setActiveChat(null); }, [chat.id]);
  useEffect(() => {
    AsyncStorage.getItem(draftKey).then((v) => { if (v) setText(v); }).catch(() => {}).then(() => setDraftReady(true));
  }, [draftKey]);
  useEffect(() => {
    if (!draftReady) return;
    AsyncStorage.setItem(draftKey, text).catch(() => {});
  }, [text, draftReady, draftKey]);
  useEffect(() => (chat.kind === 'group' ? undefined : ChatStore.listenChat(chat.id, (d) => d && setStatus(d.status || 'active'), () => {})), [chat.id]);
  useEffect(() => ChatStore.listenMessages(chat.id, (l) => {
    // profanity auto-delete: the sender's own device soft-deletes its bad-language messages (rules allow sender only); everyone sees them as deleted
    if (!readOnly) l.forEach((m) => { if (m.from === me.uid && !m.deleted && m.kind !== 'image' && m.kind !== 'file' && containsProfanity(m.text || '')) ChatStore.deleteMessage(chat.id, chat.kind, m.id).catch(() => {}); });
    setMsgs(l); setMsgsLoaded(true); setTimeout(() => ref.current && ref.current.scrollToEnd({ animated: true }), 80); },
    () => setWarn('No connection to the chat server.'), chat.kind), [chat.id]);
  const push = async (m, preview) => {
    try { await ChatStore.sendMessage(chat.id, me, m, preview, chat.kind); } catch (e) { setWarn('Not sent. Check the internet.'); }
  };
  const send = async (force) => {
    const v = text.trim();
    if (!v) return;
    if (containsProfanity(v)) { setWarn('Not sent: bad language is not allowed here.'); return; }
    // Link shield: only the link itself leaves the phone, never the message.
    const u = (v.match(/https?:\/\/[^\s]+/i) || [])[0];
    if (u && force !== true) {
      let res = linkCache.current[u];
      if (!res) {
        try {
          const idToken = await ChatStore.getIdToken();
          const r = await fetch('/api/ai/link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken, url: u }) });
          if (r.ok) { res = await r.json(); linkCache.current[u] = res; }
        } catch (e) { res = null; }
      }
      if (res && res.risk && res.risk !== 'safe') { setLinkWarn({ url: u, why: res.why || '', risk: res.risk }); return; }
    }
    setWarn(''); setText('');
    push({ text: v, ...(reply ? { replyTo: reply } : {}) }, v.slice(0, 60));
    setReply(null); setEmoji(false);
  };
  const attachWeb = async (kind) => {
    try {
      const f = await pickWeb(kind === 'image' ? 'image/*' : '*/*');
      if (!f) return;
      if (kind === 'image') {
        const b = await shrinkImage(f);
        if (b.length > MAX_FILE_B64) { setWarn('Photo is too big. Pick a smaller one.'); return; }
        push({ kind: 'image', mime: 'image/jpeg', data: b }, '📷 Photo');
      } else {
        if (containsProfanity(f.name || '')) { setWarn('Not sent: bad language is not allowed here.'); return; }
        if (f.size > 500000) { setWarn('File is too big (limit about 500 KB).'); return; }
        const b = await readB64(f);
        if (b.length > MAX_FILE_B64) { setWarn('File is too big (limit about 500 KB).'); return; }
        push({ kind: 'file', mime: f.type || 'application/octet-stream', fileName: f.name, data: b }, '📄 ' + f.name);
      }
    } catch (e) { setWarn('Not sent. Check the internet.'); }
  };
  const attach = () => {
    if (Platform.OS === 'web') { setAttachSheet(true); return; }
    Alert.alert(tr('Send'), tr('Choose what to send'), [
      { text: tr('Photo'), onPress: async () => {
        const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.2, base64: true });
        if (r.canceled || !r.assets || !r.assets[0].base64) return;
        const b = r.assets[0].base64;
        if (b.length > MAX_FILE_B64) { setWarn('Photo is too big. Pick a smaller one.'); return; }
        push({ kind: 'image', mime: r.assets[0].mimeType || 'image/jpeg', data: b }, '📷 Photo');
      } },
      { text: tr('File'), onPress: async () => {
        const r = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
        if (r.canceled || !r.assets || !r.assets[0]) return;
        const a = r.assets[0];
        if (containsProfanity(a.name || '')) { setWarn('Not sent: bad language is not allowed here.'); return; }
        if ((a.size || 0) > 500000) { setWarn('File is too big (limit about 500 KB).'); return; }
        const b = await FileSystem.readAsStringAsync(a.uri, { encoding: FileSystem.EncodingType.Base64 });
        if (b.length > MAX_FILE_B64) { setWarn('File is too big (limit about 500 KB).'); return; }
        push({ kind: 'file', mime: a.mimeType || 'application/octet-stream', fileName: a.name, data: b }, '📄 ' + a.name);
      } },
      { text: tr('Cancel'), style: 'cancel' },
    ]);
  };
  const openFile = async (m) => {
    if (Platform.OS === 'web') { const l = document.createElement('a'); l.href = `data:${m.mime || 'application/octet-stream'};base64,${m.data}`; l.download = m.fileName || 'file'; l.click(); return; }
    try {
      const path = FileSystem.cacheDirectory + (m.fileName || 'file');
      await FileSystem.writeAsStringAsync(path, m.data, { encoding: FileSystem.EncodingType.Base64 });
      Alert.alert(tr('Saved'), (m.fileName || 'file'));
    } catch (e) { Alert.alert(tr('Could not save the file')); }
  };
  const rows = []; let lastDay = '';
  msgs.forEach((m) => { const d = dayLabel(m.createdAt); if (d !== lastDay) { rows.push({ id: 'd' + d + m.id, sep: d }); lastDay = d; } rows.push(m); });
  const doReact = (e) => { const m = sheet; setSheet(null); ChatStore.reactMessage(chat.id, chat.kind, m.id, me.uid, e, m.reactions && m.reactions[me.uid] === e).catch(() => setWarn('Not sent. Check the internet.')); };
  const acts = sheet ? [
    ['Reply', () => setReply({ id: sheet.id, name: sheet.name, text: preview(sheet).slice(0, 80) })],
    sheet.kind ? null : ['Copy', () => Clipboard.setStringAsync(sheet.text || '')],
    sheet.from === me.uid ? ['Delete for everyone', () => ChatStore.deleteMessage(chat.id, chat.kind, sheet.id).catch(() => setWarn('Not sent. Check the internet.'))] : null,
  ].filter(Boolean) : [];
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      {...(WEB ? { onTouchStart: (e) => { const t = e.nativeEvent.touches && e.nativeEvent.touches[0]; swipe.current = t ? { x: t.pageX, y: t.pageY, t: Date.now() } : null; }, onTouchEnd: (e) => { const st = swipe.current; swipe.current = null; const t = e.nativeEvent.changedTouches && e.nativeEvent.changedTouches[0]; if (!st || !t || profView || sheet) return; const dx = t.pageX - st.x; const dy = t.pageY - st.y; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2 && Date.now() - st.t < 700 && (dx < 0 || st.x < 28)) onBack(); } } : null)}>
      <ProfileView profile={profView} onClose={() => setProfView(null)} />
      {!!linkWarn && (
        <Portal>
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,.45)', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 60 }}>
            <View style={{ width: '100%', maxWidth: 420, backgroundColor: T.glass, borderRadius: 18, borderWidth: 1, borderColor: T.border2, padding: 18, gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <RNText style={{ fontSize: 20 }}>{linkWarn.risk === 'danger' ? '\u26d4' : '\u26a0\ufe0f'}</RNText>
                <Text style={{ color: T.text, fontSize: 17, fontWeight: '700' }}>{tr('This link looks unsafe')}</Text>
              </View>
              <RNText style={{ color: T.sub, fontSize: 13 }} numberOfLines={2}>{linkWarn.url}</RNText>
              {!!linkWarn.why && <Text style={{ color: T.text, fontSize: 14 }}>{linkWarn.why}</Text>}
              <Text style={{ color: T.sub, fontSize: 13 }}>{tr('Do not send it if you are not sure.')}</Text>
              <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
                <Btn small kind="ghost" title={tr("Don't send")} onPress={() => setLinkWarn(null)} />
                <Btn small title={tr('Send anyway')} onPress={() => { setLinkWarn(null); send(true); }} />
              </View>
            </View>
          </View>
        </Portal>
      )}
      <Animated.View style={{ flex: 1, backgroundColor: T.wall, ...(WEB ? wallStyle : null), opacity: enter, transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>
        <View style={{ backgroundColor: WEB ? 'transparent' : T.head, paddingTop: SAFE_TOP + (WEB ? 14 : 8), paddingBottom: 8, paddingHorizontal: WEB ? 16 : 8, flexDirection: 'row', alignItems: 'center', gap: WEB ? 12 : 8 }}>
          {WEB ? <Pressable onPress={onBack} style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border2, alignItems: 'center', justifyContent: 'center' }}><Icon name="back" size={22} color={T.text} /></Pressable> : <Pressable onPress={onBack} style={{ padding: 6 }}><Icon name="back" size={24} color={T.headText} /></Pressable>}
          <Avatar uid={(chat.participants || []).find((u) => u !== me.uid) || (chat.participants || [])[0]} name={chat.title} size={WEB ? 44 : 38} group={chat.kind === 'group'} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <RNText numberOfLines={1} style={{ color: T.headText, fontSize: 17, fontWeight: '600', flexShrink: 1 }}>{chat.title}</RNText>
              {!!(chat.ai || badges[peerId]) && <Verified />}
            </View>
            <Text style={{ color: T.headText, opacity: 0.7, fontSize: 12 }}>{readOnly ? 'Read only. You are viewing as a parent.' : me.role === 'child' ? 'Your parent can see your chats.' : ' '}</Text>
          </View>
          {WEB && <Pressable onPress={() => setWallOpen((v) => !v)} style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border2, alignItems: 'center', justifyContent: 'center' }}><RNText style={{ fontSize: 17 }}>🎨</RNText></Pressable>}
          {chat.kind !== 'group' && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border2, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 }}><RNText style={{ fontSize: 15 }}>🔥</RNText><RNText style={{ color: T.text, fontWeight: '700', fontSize: 14 }}>{streak}</RNText></View>}
        </View>
        {WEB && wallOpen && <View style={{ backgroundColor: T.glass, marginHorizontal: 10, padding: 10, borderRadius: 16, borderWidth: 1, borderColor: T.border2, gap: 8 }}>
          <RNText style={{ color: T.sub, fontSize: 13 }}>{tr('Chat background (this device)')}</RNText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {[['', T.wall], ['linear-gradient(160deg,#1B2650,#0B1020)', '#1B2650'], ['linear-gradient(160deg,#0F3D3A,#0B1020)', '#0F3D3A'], ['linear-gradient(160deg,#4A1F4F,#120B20)', '#4A1F4F'], ['linear-gradient(160deg,#5A2A2A,#1A0D0D)', '#5A2A2A'], ['linear-gradient(160deg,#E8ECFF,#C9D3FF)', '#C9D3FF'], ['linear-gradient(160deg,#DFF7EE,#B6EBD8)', '#B6EBD8'], ['linear-gradient(160deg,#FFE9D6,#FFD0B0)', '#FFD0B0']].map(([v, c], i) => <Pressable key={i} onPress={() => setWallpaper(v)} style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: c, borderWidth: wall === v ? 3 : 1, borderColor: wall === v ? T.accent : T.border2 }} />)}
          </View>
          <Btn small kind="ghost" title="Pick a photo" onPress={pickWall} />
        </View>}
        <FlatList ref={ref} style={{ flex: 1 }} data={rows} keyExtractor={(m) => m.id} contentContainerStyle={{ gap: 4, padding: 10 }}
          ListEmptyComponent={!msgsLoaded
            ? <View style={{ padding: 8, gap: 10 }}>
              <Skeleton w="55%" h={34} r={12} />
              <Skeleton w="42%" h={30} r={12} style={{ alignSelf: 'flex-end' }} />
              <Skeleton w="62%" h={30} r={12} />
              <Skeleton w="38%" h={34} r={12} style={{ alignSelf: 'flex-end' }} />
            </View>
            : <Text style={[s.sub, { textAlign: 'center', marginTop: 26 }]}>No messages yet. Say hi 👋</Text>}
          renderItem={({ item }) => item.sep
            ? <View style={{ alignSelf: 'center', backgroundColor: T.glass, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3, marginVertical: 6 }}><Text style={{ color: T.sub, fontSize: 12 }}>{item.sep}</Text></View>
            : <Bubble item={item} me={me} readOnly={readOnly} onReply={(m) => setReply({ id: m.id, name: m.name, text: preview(m).slice(0, 80) })} onMenu={setSheet} openFile={openFile} />} />
        {!!warn && <Text style={[s.err, { paddingHorizontal: 12 }]}>{warn}</Text>}
        {!readOnly && status !== 'active' && <Text style={[s.sub, { padding: 12 }]}>Waiting for the friend request to be accepted.</Text>}
        {!readOnly && status === 'active' && (
          <View>
            {!!reply && (
              <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: T.glass, marginHorizontal: 6, padding: 8, borderTopLeftRadius: 12, borderTopRightRadius: 12, borderLeftWidth: 4, borderLeftColor: T.accent }}>
                <View style={{ flex: 1 }}><RNText style={{ color: T.accent, fontWeight: '700', fontSize: 13 }}>{reply.name}</RNText><RNText numberOfLines={1} style={{ color: T.sub, fontSize: 13 }}>{reply.text}</RNText></View>
                <Pressable onPress={() => setReply(null)} style={{ transform: [{ rotate: '45deg' }] }}><Icon name="plus" size={22} color={T.sub} /></Pressable>
              </View>
            )}
            {schedList.map((x) => <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: T.glass, marginHorizontal: 6, marginBottom: 4, padding: 8, borderRadius: 12 }}><View style={{ flex: 1 }}><RNText numberOfLines={1} style={{ color: T.text, fontSize: 13 }}>⏰ {new Date(x.at).toLocaleString()}</RNText><RNText numberOfLines={1} style={{ color: T.sub, fontSize: 13 }}>{x.text}</RNText></View><Pressable onPress={() => delSched(x.id)}><RNText style={{ color: T.sub, fontSize: 18, padding: 4 }}>✕</RNText></Pressable></View>)}
            {WEB && schedOpen && <View style={{ backgroundColor: T.glass, marginHorizontal: 6, marginBottom: 4, padding: 10, borderRadius: 14, gap: 8 }}>
              <RNText style={{ color: T.sub, fontSize: 13 }}>{tr('Send the typed message at:')}</RNText>
              {React.createElement('input', { type: 'datetime-local', value: schedAt, onChange: (e) => setSchedAt(e.target.value), style: { padding: 10, borderRadius: 10, border: '1px solid rgba(255,255,255,.2)', background: 'transparent', color: T.text, fontSize: 16 } })}
              <Btn small title="Schedule" onPress={addSched} />
              <RNText style={{ color: T.sub, fontSize: 12 }}>{tr('Sent by the server at that time, even if the app is closed.')}</RNText>
            </View>}
            {stickerSheet && <View style={{ backgroundColor: T.glass, marginHorizontal: 6, marginBottom: 4, padding: 8, borderRadius: 14, gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <RNText style={{ color: T.text, fontSize: 13, fontWeight: '700' }}>{L2('ستيكرات', 'Stickers')}</RNText>
                <Pressable onPress={() => setStickerSheet(false)} style={{ padding: 4 }}><RNText style={{ color: T.sub, fontSize: 16 }}>✕</RNText></Pressable>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {Object.keys(STICKERS).map((id) => <Pressable key={id} onPress={() => { push({ kind: 'sticker', sticker: id }, STICKERS[id].label); setStickerSheet(false); }} style={{ alignItems: 'center', padding: 4 }}>
                  <Sticker id={id} size={52} />
                  <RNText style={{ color: T.sub, fontSize: 10, marginTop: 2 }}>{STICKERS[id].label}</RNText>
                </Pressable>)}
              </ScrollView>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                {myStickers.map((st) => <Pressable key={st.id} onPress={() => { push({ kind: 'sticker', data: st.b64 }, '🌟 Sticker'); setStickerSheet(false); }} onLongPress={() => saveStickers(myStickers.filter((x) => x.id !== st.id))} delayLongPress={400} style={{ padding: 2 }}>
                  <Image source={{ uri: 'data:image/jpeg;base64,' + st.b64 }} style={{ width: 52, height: 52, borderRadius: 10 }} />
                </Pressable>)}
                <Pressable onPress={addSticker} disabled={stickerBusy} style={{ width: 52, height: 52, borderRadius: 10, backgroundColor: T.fill, alignItems: 'center', justifyContent: 'center' }}>
                  <RNText style={{ color: T.text, fontSize: 20 }}>{stickerBusy ? '…' : '＋'}</RNText>
                </Pressable>
              </View>
              <RNText style={{ color: T.sub, fontSize: 11 }}>{L2('كل صورة بتتراجع قبل ما تتحفظ، والستيكرات على الموبايل ده بس. دوس مطول على ستيكر بتاعك عشان تمسحه.', 'Every photo is checked before it is kept, and your stickers stay on this phone. Long-press one of yours to delete it.')}</RNText>
            </View>}
            {emoji && <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', backgroundColor: T.glass, padding: 6, marginHorizontal: 6, borderRadius: 12 }}>{EMOJIS.map((e) => <Pressable key={e} onPress={() => setText((v) => v + e)} style={{ padding: 7 }}><RNText style={{ fontSize: 26 }}>{e}</RNText></Pressable>)}</View>}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6, paddingBottom: 10 }}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: T.bubbleIn, borderRadius: WEB ? 22 : 26, paddingHorizontal: 8, minHeight: 46 }}>
                <Pressable onPress={() => { setStickerSheet((v) => !v); setEmoji(false); }} style={{ padding: 6 }}><RNText style={{ fontSize: 20 }}>🧩</RNText></Pressable>
                <Pressable onPress={() => { setEmoji((v) => !v); setStickerSheet(false); }} style={{ padding: 6 }}><RNText style={{ fontSize: 22 }}>{emoji ? '⌨️' : '😊'}</RNText></Pressable>
                <TextInput style={[s.input, { flex: 1, minWidth: 0 }, WEB && { outlineStyle: 'none', outlineWidth: 0, backgroundColor: 'transparent', borderWidth: 0 }]} value={text} onChangeText={setText} placeholder={tr('Message')} placeholderTextColor={T.ph} onSubmitEditing={() => send()} />
                {WEB && rec > 0 && <RNText style={{ color: '#FF5D7A', fontSize: 13, marginRight: 6, fontWeight: '700' }}>● {rec - 1}s</RNText>}
                <Pressable onPress={attach} style={{ padding: 8 }}><Icon name="clip" size={21} color={T.sub} sw={2} /></Pressable>
              </View>
              <Animated.View style={{ transform: [{ scale: sc }] }}>
                <Pressable onPress={has ? send : (WEB ? toggleRec : attach)} style={{ width: 46, height: 46, borderRadius: WEB ? 16 : 23, backgroundColor: T.fab, ...(WEB ? { backgroundImage: GR() } : null), alignItems: 'center', justifyContent: 'center' }}>
                  {!has && rec > 0 ? <RNText style={{ fontSize: 16 }}>⏹️</RNText> : <Icon name={has ? 'send' : (WEB ? 'mic' : 'camera')} size={22} color="#fff" sw={2} />}
                </Pressable>
              </Animated.View>
            </View>
          </View>
        )}
      </Animated.View>
      {attachSheet && (
        <Modal transparent animationType="fade" onRequestClose={() => setAttachSheet(false)}>
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }} onPress={() => setAttachSheet(false)}>
            <View style={{ backgroundColor: T.glass, borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: 'hidden', paddingBottom: 10 }}>
              <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 4 }}><View style={{ width: 42, height: 4, borderRadius: 2, backgroundColor: T.sep }} /></View>
              {[['🖼️', 'Photo', () => attachWeb('image')], ['📄', 'File', () => attachWeb('file')], ['⏰', 'Send later', () => setSchedOpen(true)]].map(([ic, lb, fn]) => (
                <Pressable key={lb} onPress={() => { setAttachSheet(false); setTimeout(fn, 140); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: T.sep }}>
                  <RNText style={{ fontSize: 20 }}>{ic}</RNText><Text style={{ color: T.text, fontSize: 16 }}>{lb}</Text>
                </Pressable>
              ))}
              <Pressable onPress={() => setAttachSheet(false)} style={{ padding: 16, alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: T.sep }}><Text style={{ color: T.sub, fontSize: 16 }}>Cancel</Text></Pressable>
            </View>
          </Pressable>
        </Modal>
      )}
      {!!sheet && (
        <Modal transparent animationType="fade" onRequestClose={() => setSheet(null)}>
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 28 }} onPress={() => setSheet(null)}>
            <View style={{ backgroundColor: T.glass, borderRadius: 18, overflow: 'hidden' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-around', padding: 14 }}>
                {REACTS.map((e) => <Pressable key={e} onPress={() => doReact(e)}><RNText style={{ fontSize: 30 }}>{e}</RNText></Pressable>)}
              </View>
              {acts.map(([l, fn]) => (
                <Pressable key={l} onPress={() => { setSheet(null); fn(); }} style={{ padding: 15, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: T.sep }}>
                  <Text style={{ color: l === 'Delete for everyone' ? T.bad : T.text, fontSize: 16 }}>{l}</Text>
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Modal>
      )}
    </KeyboardAvoidingView>
  );
}

// ---------- Family (parent controls, remote) ----------
const hm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const fmtHM = (sec) => Math.floor(sec / 3600) + 'h ' + Math.floor((sec % 3600) / 60) + 'm';
function Seg({ opts, val, onPick }) {
  return (
    <View style={s.seg}>
      {opts.map(([v, l]) => (
        <Pressable key={String(v)} style={[s.segItem, val === v && s.segOn]} onPress={() => onPick(v)}>
          <Text style={[s.segText, val === v && { fontWeight: '700' }]}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}
function Family({ onGo }) {
  const [user, setUser] = useState(undefined);
  const [me, setMe] = useState(null);
  const [kids, setKids] = useState([]);
  const [kid, setKid] = useState(null);
  const [ctl, setCtl] = useState({});
  const [dev, setDev] = useState(null);
  const [rep, setRep] = useState([]);
  const [preview, setPreview] = useState(false);
  const [q, setQ] = useState('');
  const [site, setSite] = useState('');
  const [okSite, setOkSite] = useState('');
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => ChatStore.onAuth((u) => { setUser(u || null); if (!u) setMe(null); }), []);
  useEffect(() => {
    if (!user) return undefined;
    let dead = false;
    ChatStore.getProfile(user.uid).then((p) => { if (!dead) setMe(p); }).catch(() => {});
    return () => { dead = true; };
  }, [user]);
  useEffect(() => (me && me.role === 'parent' ? ChatStore.listChildren(me.uid, (k) => { setKids(k); setKid((c) => c || (k[0] && k[0].uid) || null); }, () => {}) : undefined), [me]);
  useEffect(() => {
    if (!kid) return undefined;
    const a = ChatStore.listenControls(kid, (c) => setCtl(c || {}));
    const b = ChatStore.listenDevice(kid, setDev);
    const d = ChatStore.listenReports(kid, setRep);
    return () => { a(); b(); d(); };
  }, [kid]);

  const head = <Text style={s.h1}>Family</Text>;
  if (user === undefined) return <View style={s.page} />;
  if (!user || !me) return <ScrollView contentContainerStyle={s.page}>{head}<Glass><Text style={s.p}>Sign in from the Chat tab to manage your family.</Text><Btn title="Open Chat" onPress={() => onGo('chat')} /></Glass></ScrollView>;
  if (me.role !== 'parent') return <ScrollView contentContainerStyle={s.page}>{head}<Glass><Text style={s.p}>Your parent manages the limits, bedtime and blocked sites for this phone.</Text></Glass></ScrollView>;
  // The same shell the child sees, fed by what the phone reported. Native actions stay native.
  if (preview) {
    return (
      <View style={{ flex: 1 }}>
        <ChildHome
          feed={{
            apps: ((dev && dev.apps) || []).map((a) => ({ pkg: a.p, label: a.l })),
            st: { installed: ((dev && dev.apps) || []).map((a) => a.p), blocked: ctl.blockedApps || [] },
            ctl,
            usage: (dev && dev.usage) || {},
          }}
          info={{ allowed: (typeof ctl.limitMin === 'number' ? ctl.limitMin : 60) * 60, used: (dev && dev.used) || 0 }}
          lang={LANG} theme={T.tint === 'dark' ? 'dark' : 'light'}
          onLang={() => { }} onTheme={() => { }} onOpen={() => { }} needParent={() => { }}
          onExit={() => setPreview(false)} start="home"
        />
      </View>
    );
  }
  if (!kids.length) return <ScrollView contentContainerStyle={s.page}>{head}{WEB && (<>
    <View style={{ borderRadius: 26, padding: 20, backgroundImage: T.tint === 'light' ? NAVY : 'linear-gradient(135deg,#4a56d8,#1fb59d)', animationName: 'sgUp', animationDuration: '.5s', animationFillMode: 'both' }}>
      <RNText style={{ color: 'rgba(255,255,255,.8)', fontSize: 13 }}>{tr('Family')}</RNText>
      <RNText style={{ color: '#fff', fontSize: 26, fontWeight: '800', marginVertical: 4 }}>0 children linked</RNText>
    </View>
    <View style={{ flexDirection: 'row', gap: 10 }}><StatCard label="Screen time" value="0h 0m" /><StatCard label="Blocked" value="0" /></View></>)}<Glass><Text style={s.p}>No children linked yet. A child signs up with your username as parent.</Text></Glass></ScrollView>;

  const save = (patch) => { setMsg(''); ChatStore.saveControls(kid, patch).catch(() => setMsg('Not saved. Check the internet.')); };
  const lim = typeof ctl.limitMin === 'number' ? ctl.limitMin : 60;
  const bed = ctl.bedtime || { on: false, start: 1260, end: 420 };
  const lims = ctl.appLimits || {};
  const blocked = ctl.blockedSites || [];
  const allowed = ctl.allowedSites || [];
  const seen = dev && dev.lastSeen && dev.lastSeen.toMillis ? dev.lastSeen.toMillis() : 0;
  const ageH = seen ? (Date.now() - seen) / 3600000 : null;
  const apps = (dev && dev.apps) || [];
  const topP = ((dev && dev.top) || []).map((t) => t.p);
  const needle = q.trim().toLowerCase();
  const shown = needle ? apps.filter((a) => a.l.toLowerCase().includes(needle)).slice(0, 8) : apps.filter((a) => lims[a.p] || topP.includes(a.p)).slice(0, 10);
  const step = (k, d) => save({ bedtime: { ...bed, [k]: (bed[k] + d + 1440) % 1440 } });
  const addTo = (key, list, v, clr) => { const x = v.trim().toLowerCase(); if (x.length < 3 || list.includes(x)) return; save({ [key]: [...list, x] }); clr(''); };
  const del = (key, list, x) => save({ [key]: list.filter((y) => y !== x) });
  const setAppLim = (pkg, m) => { const n = { ...lims }; if (m) n[pkg] = m; else delete n[pkg]; save({ appLimits: n }); };
  const setKidPin = () => { if (!/^\d{4}$/.test(pin)) { setMsg('PIN must be 4 digits.'); return; } save({ pinHash: sha256('safeguard-salt:' + pin) }); setPin(''); setMsg('PIN sent to the child phone.'); };
  const tot = rep.reduce((a, r) => a + (r.used || 0), 0);
  const blk = rep.reduce((a, r) => a + (r.blocked || 0), 0);
  const agg = {};
  rep.forEach((r) => (r.top || []).forEach((t) => { agg[t.l] = (agg[t.l] || 0) + t.s; }));
  const topApps = Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 5);
  // What the child asked for, waiting on this screen. Answering writes to controls/{childUid}
  // and the child phone applies it; the ask disappears once it has been read there.
  // Today per app: the limit the parent set, against what the phone counted today.
  const blockedApps = ctl.blockedApps || [];
  const toggleBlock = (pkg) => save({ blockedApps: blockedApps.indexOf(pkg) > -1 ? blockedApps.filter((x) => x !== pkg) : blockedApps.concat([pkg]) });
  const usageToday = (dev && dev.usage) || {};
  const limApps = Object.keys(lims).map((p) => ({ p, lim: lims[p], used: usageToday[p] || 0, l: ((apps.filter((a) => a.p === p)[0] || {}).l) || p })).sort((a, b) => b.used - a.used);
  const asks = Object.keys((dev && dev.asks) || {}).map((id) => ({ id, ...(dev.asks[id] || {}) })).filter((a) => a && a.pkg);
  const ok = (v) => <View style={[s.badge, !v && s.badgeRed, { alignSelf: 'flex-start', marginTop: 0 }]}><Text style={s.badgeText}>{v ? '● On' : '● Off'}</Text></View>;
  const tagRow = (key, list) => (
    <View style={s.chips}>{list.map((x) => (<Pressable key={x} style={s.chip} onPress={() => del(key, list, x)}><Text style={s.chipText}>{x}  ✕</Text></Pressable>))}</View>
  );
  const stepper = (label, k) => (
    <View style={[s.rowBetween, { marginVertical: 4 }]}>
      <Text style={s.p}>{label}</Text>
      <View style={s.row}><Btn small kind="ghost" title="−" onPress={() => step(k, -30)} /><Text style={[s.h2, { marginBottom: 0, minWidth: 56, textAlign: 'center' }]}>{hm(bed[k])}</Text><Btn small kind="ghost" title="+" onPress={() => step(k, 30)} /></View>
    </View>
  );
  return (
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      {head}
      {WEB && (<>
        <View style={{ borderRadius: 26, padding: 20, overflow: 'hidden', backgroundImage: T.tint === 'light' ? NAVY : 'linear-gradient(135deg,#4a56d8,#1fb59d)', animationName: 'sgUp', animationDuration: '.5s', animationFillMode: 'both' }}>
          <RNText style={{ color: 'rgba(255,255,255,.8)', fontSize: 13 }}>{tr('Family')}</RNText>
          <RNText style={{ color: '#fff', fontSize: 26, fontWeight: '800', letterSpacing: -0.5, marginVertical: 4 }}>{kids.length} {kids.length === 1 ? 'child' : 'children'} linked</RNText>
          <RNText style={{ color: 'rgba(255,255,255,.85)', fontSize: 13.5 }}>{(kids.find((k) => k.uid === kid) || kids[0] || {}).name || ''}{ageH !== null ? (ageH < 0.25 ? ' · online' : ' · last seen ' + Math.round(ageH) + 'h ago') : ''}</RNText>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Glass><RNText style={{ color: T.sub, fontSize: 12.5 }}>{tr('Screen time')}</RNText><RNText style={{ color: T.text, fontSize: 22, fontWeight: '800', marginTop: 4 }}>{fmtHM(tot)}</RNText></Glass></View>
          <View style={{ flex: 1 }}><Glass><RNText style={{ color: T.sub, fontSize: 12.5 }}>{tr('Blocked')}</RNText><RNText style={{ color: T.text, fontSize: 22, fontWeight: '800', marginTop: 4 }}>{blk}</RNText></Glass></View>
        </View>
      </>)}
      {kids.length > 1 && <View style={s.chips}>{kids.map((k) => (<Pressable key={k.uid} style={[s.chip, kid === k.uid && s.chipOn]} onPress={() => setKid(k.uid)}><Text style={[s.chipText, kid === k.uid && { color: '#fff' }]}>{k.name}</Text></Pressable>))}</View>}
      {!!msg && <Text style={s.err}>{msg}</Text>}

      {asks.length ? (
        <Glass>
          <Text style={s.h2}>{tr('Requests')}</Text>
          <Text style={s.sub}>{tr('Your child asked for these. Allowing an app puts it in their store with an Install button.')}</Text>
          {asks.map((a) => (
            <View key={a.id} style={[s.rowBetween, { marginTop: 10 }]}>
              <View style={{ flex: 1 }}>
                <Text style={s.p}>{a.name || a.pkg}</Text>
                <Text style={s.sub}>{a.kind === 'time' ? tr('More time') : tr('An app')} · {a.pkg}</Text>
              </View>
              <View style={s.row}>
                <Btn small title={tr('Allow')} onPress={() => { if (a.pkg) { const cur = ctl.approvedApps || []; if (!cur.some((x) => x && x.pkg === a.pkg)) save({ approvedApps: cur.concat([{ pkg: a.pkg, name: a.name || a.pkg }]) }); } ChatStore.answerAsk(kid, a.id, 'yes', a); }} />
                <Btn small kind="ghost" title={tr('Not now')} onPress={() => ChatStore.answerAsk(kid, a.id, 'no', a)} />
              </View>
            </View>
          ))}
        </Glass>
      ) : null}

      <Glass>
        <Text style={s.h2}>{tr('Blocked apps')}</Text>
        <Text style={s.sub}>{tr('A blocked app disappears from the child phone and cannot be opened. This reaches the phone by itself.')}</Text>
        {apps.slice(0, 14).map((a) => (
          <Pressable key={a.p} onPress={() => toggleBlock(a.p)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }, pressed && { opacity: 0.7 }]}>
            <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: blockedApps.indexOf(a.p) > -1 ? T.accent : T.border2, backgroundColor: blockedApps.indexOf(a.p) > -1 ? T.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              {blockedApps.indexOf(a.p) > -1 ? <Icon name="check" size={13} color="#fff" sw={3} /> : null}
            </View>
            <Text style={{ color: T.text, fontSize: 15, flex: 1 }} numberOfLines={1}>{a.l}</Text>
          </Pressable>
        ))}
        {!apps.length ? <Text style={s.sub}>{tr('The phone has not sent its app list yet.')}</Text> : null}
      </Glass>

      {limApps.length ? (
        <Glass>
          <Text style={s.h2}>{tr('Today per app')}</Text>
          <Text style={s.sub}>{tr('Time used today against the limit you set for each app.')}</Text>
          {limApps.map((x) => (
            <View key={x.p} style={[s.rowBetween, { marginTop: 8 }]}>
              <Text style={[s.p, { flex: 1 }]} numberOfLines={1}>{x.l}</Text>
              <Text style={s.p}>{Math.floor(x.used / 60)}m / {x.lim}m</Text>
            </View>
          ))}
        </Glass>
      ) : null}

      <Glass>
        <Text style={s.h2}>Child's phone</Text>
        {dev ? (<>
          <View style={s.rowBetween}><Text style={s.p}>Protection</Text>{ok(dev.svc)}</View>
          <View style={s.rowBetween}><Text style={s.p}>Uninstall lock</Text>{ok(dev.admin)}</View>
          <View style={s.rowBetween}><Text style={s.p}>{tr('Phone owner')}</Text>{ok(dev.owner)}</View>
          <View style={s.rowBetween}><Text style={s.p}>{tr('Notification access')}</Text>{ok(dev.notif)}</View>
          <View style={[s.row, { marginTop: 10 }]}><Btn small title={tr('Open the child phone')} onPress={() => setPreview(true)} /></View>
          <View style={s.rowBetween}><Text style={s.p}>Used today</Text><Text style={s.h2}>{fmtHM(dev.used || 0)}</Text></View>
          {ageH !== null && ageH > 3 && <Text style={s.err}>Phone not heard from for {Math.floor(ageH)}h</Text>}
        </>) : <Text style={s.sub}>Not reported yet</Text>}
      </Glass>

      <Glass>
        <Text style={s.h2}>Daily limit</Text>
        <Seg opts={[[0, 'Off'], [30, '30m'], [60, '1h'], [120, '2h'], [180, '3h']]} val={lim} onPick={(v) => save({ limitMin: v })} />
      </Glass>

      <Glass>
        <View style={s.rowBetween}><Text style={s.h2}>Bedtime</Text><Switch value={!!bed.on} onValueChange={(v) => save({ bedtime: { ...bed, on: v } })} trackColor={{ true: T.ok }} /></View>
        {!!bed.on && (<>{stepper('Start', 'start')}{stepper('End', 'end')}</>)}
        <Text style={s.sub}>Phone locks during these hours. A parent PIN gives 30 more minutes.</Text>
      </Glass>

      <Glass>
        <Text style={s.h2}>App limits</Text>
        <Field value={q} onChangeText={setQ} placeholder="Search apps" />
        {!apps.length && <Text style={s.sub}>Not reported yet</Text>}
        {shown.map((a) => (
          <View key={a.p} style={{ marginTop: 8 }}>
            <RNText style={{ color: T.text, fontSize: 15 }} numberOfLines={1}>{a.l}</RNText>
            <Seg opts={[[0, 'Off'], [30, '30m'], [60, '1h'], [120, '2h']]} val={lims[a.p] || 0} onPick={(v) => setAppLim(a.p, v)} />
          </View>
        ))}
        {!!apps.length && !shown.length && !needle && <Text style={s.sub}>Pick an app to set its daily limit.</Text>}
      </Glass>

      <Glass>
        <Text style={s.h2}>Blocked sites</Text>
        {tagRow('blockedSites', blocked)}
        <View style={s.row}><View style={{ flex: 1 }}><Field value={site} onChangeText={setSite} placeholder="Add a site or word" /></View><Btn small title="Add" onPress={() => addTo('blockedSites', blocked, site, setSite)} /></View>
        <Text style={[s.h2, { marginTop: 14 }]}>Allowed sites</Text>
        {tagRow('allowedSites', allowed)}
        <View style={s.row}><View style={{ flex: 1 }}><Field value={okSite} onChangeText={setOkSite} placeholder="Add a site or word" /></View><Btn small title="Add" onPress={() => addTo('allowedSites', allowed, okSite, setOkSite)} /></View>
        <Text style={s.sub}>Allowed sites are never blocked even if a blocked word shows up.</Text>
      </Glass>

      <Glass>
        <Text style={s.h2}>Child PIN</Text>
        <Field value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, '').slice(0, 4))} placeholder="New 4-digit PIN" keyboardType="number-pad" secureTextEntry />
        <View style={{ height: 8 }} />
        <Btn small title="Set PIN on child's phone" onPress={setKidPin} />
      </Glass>

      <Glass>
        <Text style={s.h2}>Weekly report</Text>
        {rep.length ? (<>
          <View style={s.rowBetween}><Text style={s.p}>Screen time</Text><Text style={s.h2}>{fmtHM(tot)}</Text></View>
          <View style={s.rowBetween}><Text style={s.p}>Daily average</Text><Text style={s.h2}>{fmtHM(Math.round(tot / rep.length))}</Text></View>
          <View style={s.rowBetween}><Text style={s.p}>Pages blocked</Text><Text style={s.h2}>{blk}</Text></View>
          {!!topApps.length && <Text style={[s.h2, { marginTop: 10 }]}>Most used apps</Text>}
          {topApps.map(([n, sec]) => (<View key={n} style={s.rowBetween}><RNText style={{ color: T.p, fontSize: 15, flex: 1 }} numberOfLines={1}>{n}</RNText><Text style={s.sub}>{fmtHM(sec)}</Text></View>))}
        </>) : <Text style={s.sub}>No data yet. The child phone reports while SafeGuard is running.</Text>}
      </Glass>
    </ScrollView>
  );
}

// ---------- Protect (DNS wizard, accessibility, device admin) ----------
function DNS({ needParent, parent }) {
  const [done, setDone] = useState({});
  const [test, setTest] = useState('Tap to test.');
  const [testColor, setTestColor] = useState(T.sub);
  const mark = (k) => setDone((d) => ({ ...d, [k]: true }));

  const copy = () => needParent(async () => { await Clipboard.setStringAsync(DNS_HOST); mark(1); Alert.alert(tr('Copied'), tr('Address copied. Now tap "Open settings".')); });
  const openNet = () => needParent(() => { mark(2); Linking.sendIntent('android.settings.WIRELESS_SETTINGS').catch(() => Linking.openSettings()); });
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  const runTest = () => needParent(async () => {
    setTest('Testing…'); setTestColor(T.sub);
    try {
      await withTimeout(fetch('https://www.google.com', { method: 'HEAD' }), 6000);
    } catch (e) { setTest('No internet, try again when connected.'); return; }
    let blocked = false;
    try { await withTimeout(fetch('https://www.pornhub.com', { method: 'HEAD' }), 6000); } catch (e) { blocked = true; }
    if (blocked) { setTest('Working: an adult test site was blocked.'); setTestColor(T.ok); mark(3); mark(4); }
    else { setTest('Not working yet: the test site still loads. Check steps 2 and 3.'); setTestColor(T.bad); }
  });

  return (
    <ScrollView contentContainerStyle={s.page}>
      <View style={s.rowBetween}><Text style={s.h1}>DNS filter</Text>{!parent && <Text style={s.sub}>PIN needed</Text>}</View>

      <Glass>
        <Text style={s.h2}>Block adult sites</Text>
        <Text style={s.sub}>Works in Chrome, Google, Facebook and every app. About one minute.</Text>
        <Step n={1} done={done[1]} title="Copy the filter address"><Text style={s.code} selectable>{DNS_HOST}</Text><Btn small title="Copy address" onPress={copy} /></Step>
        <Step n={2} done={done[2]} title="Open the network settings" body={'Find "Private DNS" (search for it if needed), choose "Private DNS provider hostname".'}><Btn small title="Open settings" onPress={openNet} /></Step>
        <Step n={3} done={done[3]} title="Paste and Save" body="Long-press the box, tap Paste, then Save." />
        <Step n={4} done={done[4]} title="Check it works" body={test} bodyColor={testColor}><Btn small kind="ghost" title="Test now" onPress={runTest} /></Step>
      </Glass>
      <RouterGuide needParent={needParent} />
    </ScrollView>
  );
}

function Protect({ info, parent, needParent, onChangePin }) {
  return (
    <ScrollView contentContainerStyle={s.page}>
      <View style={s.rowBetween}><Text style={s.h1}>Protect</Text>{!parent && <Text style={s.sub}>PIN needed</Text>}</View>
      {PREVIEW && <Glass><Text style={s.p}>Preview mode: this build has no Android protection part, so the switches below do nothing. Install the APK to use them.</Text></Glass>}
      <Glass>
        <Text style={s.h2}>1. Screen monitor</Text>
        <Text style={s.sub}>Reads on-screen text in all apps and goes back when adult words show up. Also counts screen time everywhere.</Text>
        <View style={[s.badge, !info.svc && s.badgeRed, { alignSelf: 'flex-start', marginVertical: 8 }]}><Text style={s.badgeText}>{info.svc ? '● On' : '● Off'}</Text></View>
        {!info.svc && (<>
          <Text style={s.p}>Android 13 and newer hides this switch for apps installed from a file. First tap "App info", the three dots, then "Allow restricted settings". After that tap "Open Accessibility" and turn on SafeGuard protection.</Text>
          <View style={s.row}><Btn small kind="ghost" title="App info" onPress={() => needParent(() => SG.openAppInfo())} /><Btn small title="Open Accessibility" onPress={() => needParent(() => SG.openAccessibilitySettings())} /></View>
        </>)}
        <Text style={s.sub}>It cannot see pictures or video, so an image-only page can get through, and a normal page may be blocked by mistake.</Text>
      </Glass>

      <Glass>
        <Text style={s.h2}>2. Stop uninstall</Text>
        <Text style={s.sub}>Makes Android ask for "deactivate admin" before SafeGuard can be removed.</Text>
        <View style={[s.badge, !info.admin && s.badgeRed, { alignSelf: 'flex-start', marginVertical: 8 }]}><Text style={s.badgeText}>{info.admin ? '● On' : '● Off'}</Text></View>
        {!info.admin && <Btn small title="Turn on" onPress={() => needParent(() => SG.requestAdmin())} />}
      </Glass>

      <DeviceOwnerCard needParent={needParent} />

      <KidExtraCard needParent={needParent} />

      <Glass>
        <Text style={s.h2}>Parent PIN</Text>
        <Btn small kind="ghost" title="Change PIN" onPress={() => needParent(onChangePin)} />
        <Text style={s.sub}>A child can still switch things off in Android Settings. Google Family Link on top is the strongest setup.</Text>
      </Glass>
    </ScrollView>
  );
}

function Step({ n, done, title, body, bodyColor, children }) {
  return (
    <View style={s.step}>
      <View style={[s.num, done && { backgroundColor: T.ok }]}>{done ? <Icon name="check" size={16} color="#fff" sw={3} /> : <Text style={s.numText}>{n}</Text>}</View>
      <View style={{ flex: 1 }}>
        <Text style={s.stepTitle}>{title}</Text>
        {!!body && <Text style={[s.sub, bodyColor && { color: bodyColor }]}>{body}</Text>}
        <View style={{ marginTop: 6, alignItems: 'flex-start' }}>{children}</View>
      </View>
    </View>
  );
}


// ---------- web design skin (concept look; web only, native untouched) ----------
const WEB = Platform.OS === 'web';
const GRAD = 'linear-gradient(135deg,#6C7BFF,#27D3B5)';
const NAVY = 'linear-gradient(135deg,#1B2B4A,#3D5A80)';
const TK = WEB ? 'theme2' : 'theme';
const GR = () => (WEB && T.tint === 'light' ? NAVY : GRAD);
if (WEB && typeof document !== 'undefined' && !document.getElementById('sg-skin')) {
  const st = document.createElement('style'); st.id = 'sg-skin';
  st.textContent = '@keyframes sgUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@keyframes sgPop{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:none}}@keyframes sgPulse{0%,100%{transform:scale(1);box-shadow:0 20px 50px rgba(108,123,255,.45)}50%{transform:scale(1.06);box-shadow:0 20px 70px rgba(39,211,181,.55)}}@keyframes sgSlide{0%{transform:translateX(-100%)}100%{transform:translateX(350%)}}@keyframes sgRad{0%{transform:scale(.4);opacity:.9}100%{transform:scale(1.15);opacity:0}}@keyframes sgGlow{0%,100%{opacity:.75}50%{opacity:1}}@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}*{-webkit-tap-highlight-color:transparent}body{-webkit-font-smoothing:antialiased;font-family:Inter,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}';
  st.textContent += '@keyframes sgBar{from{width:0%}to{width:100%}}@keyframes sgFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}@keyframes sgRow{from{opacity:0;transform:translateX(-10px)}to{opacity:1;transform:none}}[role=button]:hover{filter:brightness(1.03)}';
  st.textContent += '[role=button],[tabindex="0"]{transition:transform .15s cubic-bezier(.22,.9,.3,1),opacity .2s,filter .2s}[role=button]:active{transform:scale(.96)}@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;transition-duration:.01ms!important}}';
  st.textContent += '.sg-rip{position:fixed;border-radius:50%;pointer-events:none;background:rgba(61,90,128,.22);transform:scale(0);animation:sgRip .5s ease-out forwards;z-index:2147483000}@keyframes sgRip{to{transform:scale(1);opacity:0}}';
  document.head.appendChild(st);
  // light tap ripple and tiny vibration (Android WebView/Chrome); skipped with reduced motion
  try {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lastBuzz = 0;
    document.addEventListener('pointerdown', (e) => {
      const t = e.target && e.target.closest && e.target.closest('[role=button],[tabindex="0"],button,a');
      if (!t || reduce) return;
      const now = Date.now();
      if (navigator.vibrate && now - lastBuzz > 60) { lastBuzz = now; try { navigator.vibrate(6); } catch (er) { /* ignore */ } }
      const r = t.getBoundingClientRect(); const d = Math.min(Math.max(r.width, r.height, 40), 160);
      const el = document.createElement('div'); el.className = 'sg-rip';
      el.style.cssText = 'left:' + (e.clientX - d / 2) + 'px;top:' + (e.clientY - d / 2) + 'px;width:' + d + 'px;height:' + d + 'px';
      document.body.appendChild(el); setTimeout(() => el.remove(), 520);
    }, true);
  } catch (e) { /* ignore */ }
}
const webSkin = (T, o) => {
  if (!WEB) return o;
  const dark = T.tint === 'dark';
  const GRAD = dark ? 'linear-gradient(135deg,#6C7BFF,#27D3B5)' : NAVY;
  const LX = dark ? {} : {
    root: { backgroundImage: 'radial-gradient(420px 320px at 90% -5%,rgba(120,160,220,.35),transparent 70%),radial-gradient(380px 320px at -10% 100%,rgba(130,200,190,.30),transparent 70%),radial-gradient(260px 260px at 50% 45%,rgba(190,170,230,.18),transparent 70%)' },
    glass: { backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', borderColor: 'rgba(255,255,255,.85)', boxShadow: '0 8px 28px -14px rgba(27,43,74,.22)' },
    pill: { backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', borderColor: 'rgba(255,255,255,.85)', boxShadow: '0 8px 28px -14px rgba(27,43,74,.22)' },
    chip: { backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', borderColor: 'rgba(255,255,255,.85)' },
    seg: { backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', borderColor: 'rgba(255,255,255,.85)' },
    btn: { boxShadow: '0 12px 30px -10px rgba(27,43,74,.5)' },
    bubble: { backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', borderWidth: 1, borderColor: 'rgba(255,255,255,.8)', boxShadow: '0 6px 20px -10px rgba(27,43,74,.3)' },
  };
  const out = { ...o,
    root: { ...o.root, backgroundImage: dark ? 'radial-gradient(420px 300px at 85% -5%,rgba(108,123,255,.26),transparent 70%),radial-gradient(380px 300px at -10% 105%,rgba(39,211,181,.16),transparent 70%)' : 'radial-gradient(420px 300px at 85% -5%,rgba(108,123,255,.16),transparent 70%),radial-gradient(380px 300px at -10% 105%,rgba(39,211,181,.12),transparent 70%)' },
    glass: { ...o.glass, borderRadius: 22, borderWidth: 1, borderColor: T.border2, animationName: 'sgUp', animationDuration: '.5s', animationFillMode: 'both', animationTimingFunction: 'cubic-bezier(.22,.9,.3,1)' },
    page: { ...o.page, animationName: 'sgUp', animationDuration: '.4s', animationFillMode: 'both', animationTimingFunction: 'cubic-bezier(.22,.9,.3,1)' },
    h1: { ...o.h1, color: T.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
    h2: { ...o.h2, fontWeight: '700' },
    btn: { ...o.btn, borderRadius: 16, backgroundImage: GRAD, boxShadow: '0 10px 26px rgba(108,123,255,.35)', transitionDuration: '.15s' },
    btnGhost: { ...o.btnGhost, backgroundImage: 'none', boxShadow: 'none' },
    btnSmall: { ...o.btnSmall, borderRadius: 14 },
    btnText: { ...o.btnText, fontWeight: '700' },
    chip: { ...o.chip, borderRadius: 20, borderWidth: 1, borderColor: T.sep },
    chipOn: { ...o.chipOn, backgroundImage: GRAD, borderColor: 'transparent' },
    seg: { ...o.seg, borderRadius: 16, padding: 4, borderWidth: 1, borderColor: T.sep },
    segItem: { ...o.segItem, borderRadius: 12, paddingVertical: 9 },
    segOn: { ...o.segOn, backgroundImage: GRAD },
    badge: { ...o.badge, borderRadius: 10 },
    nav: { position: 'absolute', left: 10, right: 10, bottom: 12, height: 66, flexDirection: 'row', backgroundColor: T.navBg, borderRadius: 24, borderWidth: 1, borderColor: T.border2, paddingBottom: 0, backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)', boxShadow: '0 14px 40px rgba(0,0,0,.35)', animationName: 'sgUp', animationDuration: '.5s', animationFillMode: 'both' },
    navBtn: { ...o.navBtn, justifyContent: 'center', paddingTop: 0, paddingBottom: 0 },
    bubble: { ...o.bubble, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 13, animationName: 'sgPop', animationDuration: '.25s', animationFillMode: 'both' },
    bIn: { ...o.bIn, borderTopLeftRadius: 20, borderBottomLeftRadius: 6 },
    bOut: { ...o.bOut, borderTopRightRadius: 20, borderBottomRightRadius: 6, backgroundColor: T.wall === '#0B1020' ? '#3A3F4C' : (dark ? '#DDE0E8' : 'rgba(27,43,74,.12)') },
    round: { ...o.round, borderRadius: 16, width: 40, height: 40 },
    pill: { ...o.pill, borderRadius: 22, backgroundColor: T.fill, borderColor: T.border2 },
    sendBtn: { ...o.sendBtn, width: 38, height: 38, borderRadius: 14, backgroundImage: GRAD },
    send: { ...o.send, backgroundImage: GRAD },
    urlInput: { ...o.urlInput, borderRadius: 16, borderWidth: 1, borderColor: T.border2 },
    num: { ...o.num, backgroundImage: GRAD },
    key: { ...o.key, borderWidth: 1, borderColor: T.border2 },
  };
  Object.keys(LX).forEach((k) => { out[k] = { ...out[k], ...LX[k] }; });
  return out;
};
const mk = (T) => StyleSheet.create(webSkin(T, {
  root: { flex: 1, backgroundColor: T.bg },
  page: { padding: 16, paddingTop: PAGE_TOP, paddingBottom: 120, gap: 14 },
  glass: { borderRadius: 16, overflow: 'hidden', backgroundColor: T.glass },
  glassInner: { padding: 14 },
  h1: { color: T.accent, fontSize: 26, fontWeight: '700' },
  h2: { color: T.text, fontSize: 17, fontWeight: '600', marginBottom: 6 },
  p: { color: T.p, fontSize: 15, lineHeight: 21, marginVertical: 4 },
  sub: { color: T.sub, fontSize: 13, marginVertical: 2 },
  big: { color: T.text, fontSize: 38, fontWeight: '700', textAlign: 'center' },
  ringText: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  btn: { backgroundColor: T.accent, borderRadius: 24, paddingVertical: 13, paddingHorizontal: 20, alignItems: 'center' },
  btnGhost: { backgroundColor: T.tintFill },
  btnSmall: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20 },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 17 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 18, backgroundColor: T.fill },
  chipOn: { backgroundColor: T.accent }, chipText: { color: T.text, fontSize: 15 },
  seg: { flexDirection: 'row', backgroundColor: T.fill, borderRadius: 10, padding: 2, marginVertical: 8 },
  segItem: { flex: 1, paddingVertical: 7, borderRadius: 8, alignItems: 'center' },
  segOn: { backgroundColor: T.segOn, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
  segText: { color: T.text, fontSize: 14 },
  badge: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 14, backgroundColor: 'rgba(48,209,88,0.16)', marginTop: 6 },
  badgeRed: { backgroundColor: 'rgba(255,69,58,0.16)' }, badgeText: { color: T.text, fontSize: 13, fontWeight: '500' },
  nav: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', backgroundColor: T.navBg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: T.sep, paddingBottom: 8, elevation: 12 }, navRow: { flexDirection: 'row' },
  navBtn: { flex: 1, alignItems: 'center', paddingTop: 9, paddingBottom: 4 },
  navIcon: { fontSize: 23 }, navLabel: { color: T.sub, fontSize: 10, marginTop: 3 },
  bubble: { maxWidth: '100%', paddingVertical: 6, paddingHorizontal: 9, borderRadius: 10, elevation: 1 },
  bIn: { alignSelf: 'flex-start', backgroundColor: T.bubbleIn, borderTopLeftRadius: 2 },
  bOut: { alignSelf: 'flex-end', backgroundColor: T.bOutBg, borderTopRightRadius: 2 },
  bubbleText: { color: T.text, fontSize: 16 }, bTime: { color: T.sub, fontSize: 10, textAlign: 'right', marginTop: 3 },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  round: { width: 36, height: 36, borderRadius: 18, backgroundColor: T.fill, alignItems: 'center', justifyContent: 'center' },
  pill: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 38, borderRadius: 19, borderWidth: 1, borderColor: T.sep, paddingLeft: 6, paddingRight: 4 },
  sendBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: T.accent, alignItems: 'center', justifyContent: 'center' },
  send: { backgroundColor: T.accent },
  input: { flex: 1, color: T.text, fontSize: 16, paddingHorizontal: 10, paddingVertical: 8 },
  urlInput: { backgroundColor: T.fill, borderRadius: 12, paddingVertical: 10 },
  err: { color: T.bad, fontSize: 13, marginVertical: 4 },
  step: { flexDirection: 'row', gap: 12, marginTop: 14 },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: T.accent, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontWeight: '700' }, stepTitle: { color: T.text, fontSize: 16, fontWeight: '600' },
  code: { color: T.code, backgroundColor: T.codeBg, borderRadius: 10, padding: 10, marginVertical: 6, fontFamily: Platform.OS === 'android' ? 'monospace' : 'Menlo', fontSize: 12 },
  pinWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  pinTitle: { color: T.text, fontSize: 22, fontWeight: '600', marginTop: 10, marginBottom: 4 },
  dots: { flexDirection: 'row', gap: 16, marginVertical: 20 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: T.text },
  pad: { width: 270, flexDirection: 'row', flexWrap: 'wrap', gap: 18, justifyContent: 'center', marginBottom: 20 },
  key: { width: 78, height: 78, borderRadius: 39, backgroundColor: T.fill, alignItems: 'center', justifyContent: 'center' },
  keyText: { color: T.text, fontSize: 30, fontWeight: '300' },
}));

const NATPAL = {
  dark: { bg: '#0B141A', grad: ['#0B141A', '#0B141A', '#0B141A'], glass: '#202C33', border: 'rgba(255,255,255,0.08)', border2: 'rgba(255,255,255,0.14)',
    fill: '#202C33', text: '#E9EDEF', sub: '#8696A0', p: '#D1D7DB', accent: '#00A884', accent2: '#25D366', fab: '#00A884', ph: '#8696A0', ring: 'rgba(255,255,255,0.12)',
    ringOn: '#00A884', code: '#53BDEB', codeBg: 'rgba(255,255,255,0.06)', navOn: 'rgba(0,168,132,0.28)', navBg: '#1F2C34', crystalBorder: 'rgba(255,255,255,0.18)',
    bubbleIn: '#202C33', wa: '#00A884', waChip: 'rgba(0,168,132,0.18)', waChipText: '#00A884', bOutBg: '#005C4B', bOutText: '#E9EDEF', sep: 'rgba(134,150,160,0.22)',
    tint: 'dark', status: 'light', crystal: ['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.02)', 'rgba(255,255,255,0.06)'], shine: 'rgba(255,255,255,0.35)',
    ok: '#25D366', bad: '#F15C6D', segOn: '#2A3942', tintFill: 'rgba(0,168,132,0.16)', head: '#1F2C34', headText: '#E9EDEF', wall: '#0B141A' },
  light: { bg: '#FFFFFF', grad: ['#FFFFFF', '#FFFFFF', '#FFFFFF'], glass: '#F0F2F5', border: 'rgba(0,0,0,0.06)', border2: 'rgba(0,0,0,0.10)',
    fill: '#F0F2F5', text: '#111B21', sub: '#667781', p: '#3B4A54', accent: '#008069', accent2: '#25D366', fab: '#25D366', ph: '#667781', ring: 'rgba(0,0,0,0.08)',
    ringOn: '#008069', code: '#027EB5', codeBg: 'rgba(0,0,0,0.05)', navOn: 'rgba(0,168,132,0.18)', navBg: '#FFFFFF', crystalBorder: 'rgba(0,0,0,0.08)',
    bubbleIn: '#FFFFFF', wa: '#008069', waChip: 'rgba(0,128,105,0.12)', waChipText: '#008069', bOutBg: '#D9FDD3', bOutText: '#111B21', sep: 'rgba(0,0,0,0.09)',
    tint: 'light', status: 'dark', crystal: ['rgba(255,255,255,0.85)', 'rgba(255,255,255,0.25)', 'rgba(255,255,255,0.55)'], shine: 'rgba(255,255,255,1)',
    ok: '#1DAA61', bad: '#EA0038', segOn: '#FFFFFF', tintFill: 'rgba(0,128,105,0.12)', head: '#008069', headText: '#FFFFFF', wall: '#EFEAE2' },
};
const WEBPAL = {
  dark: { bg: '#0B1020', grad: ['#0B1020', '#0B1020', '#0B1020'], glass: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.08)', border2: 'rgba(255,255,255,0.14)',
    fill: 'rgba(255,255,255,0.08)', text: '#EEF1FF', sub: '#98A2C8', p: '#D5DBF5', accent: '#6C7BFF', accent2: '#27D3B5', fab: '#6C7BFF', ph: '#98A2C8', ring: 'rgba(255,255,255,0.12)',
    ringOn: '#27D3B5', code: '#27D3B5', codeBg: 'rgba(255,255,255,0.06)', navOn: 'rgba(108,123,255,0.38)', navBg: 'rgba(20,26,55,0.88)', crystalBorder: 'rgba(255,255,255,0.18)',
    bubbleIn: 'rgba(255,255,255,0.10)', wa: '#6C7BFF', waChip: 'rgba(108,123,255,0.18)', waChipText: '#8D99FF', bOutBg: '#5563E6', bOutText: '#FFFFFF', sep: 'rgba(134,150,160,0.22)',
    tint: 'dark', status: 'light', crystal: ['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.02)', 'rgba(255,255,255,0.06)'], shine: 'rgba(255,255,255,0.35)',
    ok: '#34D399', bad: '#FF5D7A', segOn: 'rgba(255,255,255,0.14)', tintFill: 'rgba(108,123,255,0.16)', head: 'rgba(18,25,53,0.95)', headText: '#EEF1FF', wall: '#0B1020' },
  light: { bg: '#F6F9FD', grad: ['#F6F9FD', '#F6F9FD', '#F6F9FD'], glass: 'rgba(255,255,255,0.58)', border: 'rgba(27,43,74,0.09)', border2: 'rgba(27,43,74,0.09)',
    fill: 'rgba(27,43,74,0.07)', text: '#14213D', sub: '#6B778C', p: '#3A4863', accent: '#1B2B4A', accent2: '#3D5A80', fab: '#1B2B4A', ph: '#6B778C', ring: 'rgba(27,43,74,0.10)',
    ringOn: '#2b4366', code: '#3D5A80', codeBg: 'rgba(27,43,74,0.06)', navOn: 'rgba(27,43,74,0.14)', navBg: 'rgba(255,255,255,0.62)', crystalBorder: 'rgba(255,255,255,0.85)',
    bubbleIn: 'rgba(255,255,255,0.55)', wa: '#1B2B4A', waChip: 'rgba(27,43,74,0.10)', waChipText: '#1B2B4A', bOutBg: 'rgba(27,43,74,0.12)', bOutText: '#14213D', sep: 'rgba(27,43,74,0.09)',
    tint: 'light', status: 'dark', crystal: ['rgba(255,255,255,0.85)', 'rgba(255,255,255,0.25)', 'rgba(255,255,255,0.55)'], shine: 'rgba(255,255,255,1)',
    ok: '#1DAA61', bad: '#E5365A', segOn: 'rgba(255,255,255,0.9)', tintFill: 'rgba(27,43,74,0.08)', head: 'rgba(255,255,255,0.62)', headText: '#14213D', wall: '#F6F9FD' },
};
const PAL = WEB ? WEBPAL : NATPAL;
const STYLES = { dark: mk(PAL.dark), light: mk(PAL.light) };
let T = PAL.dark;
let s = STYLES.dark;

// ---------- owner design config ----------
// The AI may only change look and words, and the server checks every value first.
// Anything missing or invalid falls back to the built-in look, so the app cannot break from this.
const BASE_PAL = { dark: JSON.parse(JSON.stringify(PAL.dark)), light: JSON.parse(JSON.stringify(PAL.light)) };
let DESIGN = {};
const WALLS = {
  sunset: ['#FF9A8B', '#FF6A88', '#FF99AC'],
  mint: ['#D9F3E4', '#C1EADB', '#E8FBF3'],
  midnight: ['#0B1020', '#131A38', '#0B1020'],
  peach: ['#FFE7D6', '#FFD1B3', '#FFF1E6'],
  sky: ['#DCEBFF', '#C7DFFF', '#EAF3FF'],
};
const HEX = (v) => /^#[0-9a-f]{6}$/i.test(String(v || ''));
function applyDesign(ov) {
  DESIGN = ov && typeof ov === 'object' ? ov : {};
  const d = DESIGN;
  ['dark', 'light'].forEach((mode) => {
    const base = BASE_PAL[mode];
    const p = { ...base, grad: base.grad.slice() };
    if (HEX(d.accent)) { p.accent = d.accent; p.fab = d.accent; p.ringOn = d.accent; p.wa = d.accent; p.waChipText = d.accent; }
    if (HEX(d.accent2)) p.accent2 = d.accent2;
    if (HEX(d.bubbleOut)) p.bOutBg = d.bubbleOut;
    if (HEX(d.bubbleIn)) p.bubbleIn = d.bubbleIn;
    if (HEX(d.bg)) { p.bg = d.bg; p.wall = d.bg; p.grad = [d.bg, d.bg, d.bg]; }
    if (d.wallpaper && WALLS[d.wallpaper]) { p.bg = WALLS[d.wallpaper][0]; p.wall = WALLS[d.wallpaper][0]; p.grad = WALLS[d.wallpaper].slice(); }
    PAL[mode] = p;
    let built = mk(p);
    const rf = Number(d.radiusFactor);
    if (rf > 0 && Math.abs(rf - 1) > 0.001) {
      const out = {};
      Object.keys(built).forEach((k) => {
        const v = built[k];
        out[k] = v && typeof v === 'object' && typeof v.borderRadius === 'number'
          ? { ...v, borderRadius: Math.max(0, Math.min(40, Math.round(v.borderRadius * rf))) }
          : v;
      });
      built = out;
    }
    STYLES[mode] = built;
  });
}
const brand = () => (DESIGN.title ? String(DESIGN.title) : 'SafeGuard');
const aiName = () => (DESIGN.aiName ? String(DESIGN.aiName) : 'SafeGuard AI');
const aiEmoji = () => (DESIGN.aiEmoji ? String(DESIGN.aiEmoji) : '\u2728');
const L2 = (ar, en) => (LANG === 'ar' ? ar : en);

// Loads the owner design config once, then keeps it in step with Firestore.
function DesignHost({ children }) {
  const [, setV] = useState(0);
  useEffect(() => {
    let un = null;
    try { un = ChatStore.listenDesign((d) => { applyDesign(d || {}); if (typeof document !== 'undefined' && DESIGN.title) document.title = DESIGN.title; setV((x) => x + 1); }); } catch (e) { /* keep the built-in look */ }
    return () => { if (un) un(); };
  }, []);
  return children();
}
