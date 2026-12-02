# إعداد الإشعارات الحقيقية والتحكم عن بعد

## 1) قواعد Firestore
افتح Firebase Console > Firestore > Rules وأضف محتوى `firestore-rules-additions.txt` داخل `match /databases/{database}/documents`.

## 2) إشعارات push وهي مقفولة (الأندرويد)
1. Firebase Console > Project settings > Add app > Android، واكتب الـ package: `com.safeguard.app`.
2. نزّل `google-services.json` وحطه في جذر المشروع (جنب package.json).
3. في Project settings > Service accounts > Generate new private key، ثم ارفعه لـ EAS: `eas credentials` > Android > Google Service Account (FCM V1).
4. ابنِ APK جديد: `eas build -p android --profile preview`.

## 3) الدوال (Cloud Functions)
تحتاج خطة Blaze في Firebase.
```
npm i -g firebase-tools
firebase login
firebase use safeguard-chat-2de59
cd functions && npm install && cd ..
firebase deploy --only functions
```
الدوال: إشعار رسالة، رسالة مجموعة، طلب صداقة، إيقاف الحماية، الموبايل ساكت 4 ساعات، والتقرير الأسبوعي (الأحد 18:00 بتوقيت القاهرة، غيّره من TZ في functions/index.js).

## 4) الاستخدام
- موبايل الطفل: سجل دخول بحساب الطفل (مرتبط بحساب الأب). الإعدادات توصل له تلقائيًا ويبعث تقاريره كل دقيقة والتطبيق شغال.
- موبايل الأب (أو أي لاب): تبويب Family: الحد اليومي، وقت النوم، حد لكل تطبيق، مواقع محجوبة/مسموحة، تغيير PIN الطفل، والتقرير الأسبوعي.
