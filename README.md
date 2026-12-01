# Family VC (Me, Papa & Didi)

A fast, zero-bloat private Android video call app built with **React Native (Expo)** and **LiveKit** (SFU + Adaptive Bitrate + Simulcast) so calls stay smooth even on weak 4G/Wi-Fi networks.

## Project Structure

- `app/` — React Native (Expo) Android app
- `server/` — Tiny Node.js server that verifies the Family PIN, issues LiveKit room tokens (only for `me`, `papa`, `didi`), and sends "Ring" push notifications

---

## Step 1: Get Free LiveKit Keys (2 minutes)

1. Go to [cloud.livekit.io](https://cloud.livekit.io) and create a free account + project (choose a region close to you, e.g. India/Singapore, for lowest latency).
2. Copy your **WebSocket URL** (`wss://...`), **API Key**, and **API Secret**.

---

## Step 2: Configure & Run the Server

```powershell
cd server
copy .env.example .env
```

Edit `server/.env` and fill in:
- `LIVEKIT_URL`
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`
- `FAMILY_PIN` (pick any secret PIN for your family, e.g. `4829`)

Start the server:
```powershell
npm start
```

> **Tip for calling from anywhere (not just home Wi-Fi):** Deploy the `server/` folder to a free host like **Render**, **Railway**, or **Fly.io** with those same 4 environment variables.

---

## Step 3: Build the Android APK (for Me, Papa & Didi)

Because LiveKit uses native WebRTC, you build a real Android `.apk` (Expo Go won't run WebRTC):

```powershell
cd app
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

Once EAS finishes building, download the `.apk` link and install it on all 3 Android phones!

---

## Step 4: First-Time Setup on Each Phone

1. Open **Family VC** on each phone.
2. Tap **Me** (on your phone), **Papa** (on Papa's phone), or **Didi** (on Didi's phone).
3. Enter your **Family PIN** and **Server URL**.
4. Tap **Verify & Save** — next time you open the app, it's 1-tap to join or ring!
