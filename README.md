# Fiso Bazar BD

Vite + React + Firebase (Email/Password Auth, Firestore). Mobile-first, Liquid Glass UI.

## 1. Firebase setup
1. Go to the Firebase Console and create a project.
2. Authentication → Sign-in method → enable **Email/Password** only.
3. Firestore Database → create a database.
4. Firestore → Rules → paste the contents of `firestore.rules` → Publish.
5. Project settings → Your apps → add a Web app → copy the config values.

## 2. Local run
```
cp .env.example .env      # then fill in the six VITE_FIREBASE_ values
npm install
npm run dev
```

## 3. Owner (admin) account
1. Open the app and click **Sign Up** with `mderan8338@gmail.com`.
2. Choose the password yourself on the sign-up form. It is never written in any file.
3. Open the verification email from Firebase and verify the address.
4. Sign in. The owner gets the Add tab and the owner tools on Profile.
5. To make someone else an admin, enter their email in Profile → Owner tools → **Make admin**.

**Security:** the owner password was shared in a chat. Change it now: sign in and use "Forgot password", or change it in Firebase Console → Authentication → Users.

## 4. Deploy to Vercel
1. Import the GitHub repository in Vercel. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
2. Project Settings → Environment Variables: add the six `VITE_FIREBASE_` keys.
3. Firebase Console → Authentication → Settings → Authorized domains: add your Vercel domain.

## Notes
- Products update live for every signed-in customer (real-time listener).
- Customers must save City, Thana/District and WhatsApp (format: optional `+`, then 10–15 digits) before using the app. No OTP is used.
- Only Email/Password login is provided. No Apple, Google, OTP or verification-code sign-in.
