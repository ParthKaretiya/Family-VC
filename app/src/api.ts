import { MemberId } from './config';

export interface TokenResponse {
  token: string;
  livekitUrl: string;
  roomName: string;
  member: { id: MemberId; name: string };
}

function normalizeUrl(serverUrl: string): string {
  return serverUrl.trim().replace(/\/+$/, '');
}

export async function checkServerHealth(serverUrl: string): Promise<boolean> {
  try {
    const res = await fetch(`${normalizeUrl(serverUrl)}/api/health`);
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data?.ok);
  } catch {
    return false;
  }
}

export async function fetchCallToken(
  serverUrl: string,
  memberId: MemberId,
  pin: string
): Promise<TokenResponse> {
  const res = await fetch(`${normalizeUrl(serverUrl)}/api/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ memberId, pin }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Server error (${res.status})`);
  }
  return data as TokenResponse;
}

export async function registerPushToken(
  serverUrl: string,
  memberId: MemberId,
  pin: string,
  expoPushToken: string
): Promise<void> {
  await fetch(`${normalizeUrl(serverUrl)}/api/push-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ memberId, pin, expoPushToken }),
  });
}

export async function ringFamily(
  serverUrl: string,
  memberId: MemberId,
  pin: string,
  target: MemberId | 'all' = 'all'
): Promise<{ sent: number; note?: string }> {
  const res = await fetch(`${normalizeUrl(serverUrl)}/api/ring`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ memberId, pin, target }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Could not ring family');
  }
  return data;
}
