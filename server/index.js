import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { AccessToken } from 'livekit-server-sdk';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const FAMILY_PIN = process.env.FAMILY_PIN || '1234';
const ROOM_NAME = 'family-room';
const TOKENS_FILE = path.join(process.cwd(), 'push-tokens.json');

const ALLOWED_MEMBERS = {
  me: { id: 'me', name: 'Me' },
  papa: { id: 'papa', name: 'Papa' },
  didi: { id: 'didi', name: 'Didi' },
};

function loadPushTokens() {
  try {
    if (fs.existsSync(TOKENS_FILE)) {
      return JSON.parse(fs.readFileSync(TOKENS_FILE, 'utf8'));
    }
  } catch {
    // Ignore malformed file
  }
  return {};
}

function savePushTokens(tokens) {
  try {
    fs.writeFileSync(TOKENS_FILE, JSON.stringify(tokens, null, 2));
  } catch {
    // Ignore write error on read-only hosts
  }
}

let pushTokens = loadPushTokens();

function validateAuth(memberId, pin) {
  if (!ALLOWED_MEMBERS[memberId]) {
    return { ok: false, status: 403, error: 'Only Me, Papa, and Didi are allowed.' };
  }
  if (String(pin || '').trim() !== String(FAMILY_PIN).trim()) {
    return { ok: false, status: 401, error: 'Incorrect family PIN.' };
  }
  return { ok: true, member: ALLOWED_MEMBERS[memberId] };
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    configured: Boolean(
      process.env.LIVEKIT_URL &&
        process.env.LIVEKIT_API_KEY &&
        process.env.LIVEKIT_API_SECRET
    ),
  });
});

app.post('/api/token', async (req, res) => {
  const { memberId, pin } = req.body || {};
  const auth = validateAuth(memberId, pin);
  if (!auth.ok) {
    return res.status(auth.status).json({ error: auth.error });
  }

  const livekitUrl = process.env.LIVEKIT_URL;
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;

  if (!livekitUrl || !apiKey || !apiSecret) {
    return res.status(500).json({
      error: 'Server is missing LIVEKIT_URL, LIVEKIT_API_KEY, or LIVEKIT_API_SECRET.',
    });
  }

  const at = new AccessToken(apiKey, apiSecret, {
    identity: auth.member.id,
    name: auth.member.name,
    ttl: '6h',
  });

  at.addGrant({
    roomJoin: true,
    room: ROOM_NAME,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  const token = await at.toJwt();
  return res.json({
    token,
    livekitUrl,
    roomName: ROOM_NAME,
    member: auth.member,
  });
});

app.post('/api/push-token', (req, res) => {
  const { memberId, pin, expoPushToken } = req.body || {};
  const auth = validateAuth(memberId, pin);
  if (!auth.ok) {
    return res.status(auth.status).json({ error: auth.error });
  }
  if (!expoPushToken || typeof expoPushToken !== 'string') {
    return res.status(400).json({ error: 'Missing expoPushToken.' });
  }

  pushTokens[memberId] = expoPushToken;
  savePushTokens(pushTokens);
  return res.json({ ok: true });
});

app.post('/api/ring', async (req, res) => {
  const { memberId, pin, target } = req.body || {};
  const auth = validateAuth(memberId, pin);
  if (!auth.ok) {
    return res.status(auth.status).json({ error: auth.error });
  }

  const recipients = Object.keys(ALLOWED_MEMBERS).filter((id) => {
    if (id === memberId) return false;
    if (target && target !== 'all') return id === target;
    return true;
  });

  const messages = recipients
    .map((id) => pushTokens[id])
    .filter(Boolean)
    .map((to) => ({
      to,
      sound: 'default',
      priority: 'high',
      channelId: 'incoming-call',
      title: `${auth.member.name} is calling!`,
      body: 'Tap to join the Family Video Call',
      data: { type: 'incoming_call', from: auth.member.id, roomName: ROOM_NAME },
    }));

  if (messages.length === 0) {
    return res.json({ ok: true, sent: 0, note: 'No family push tokens registered yet.' });
  }

  try {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    });
    const result = await response.json();
    return res.json({ ok: true, sent: messages.length, result });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to send ring notification', details: String(err) });
  }
});

app.listen(PORT, () => {
  console.log(`Family VC server listening on http://localhost:${PORT}`);
});
