import AsyncStorage from '@react-native-async-storage/async-storage';

export type MemberId = 'me' | 'papa' | 'didi';

export interface FamilyMember {
  id: MemberId;
  label: string;
  emoji: string;
  accent: string;
}

export const FAMILY_MEMBERS: FamilyMember[] = [
  { id: 'me', label: 'Me', emoji: '🧑', accent: '#3B82F6' },
  { id: 'papa', label: 'Papa', emoji: '👨', accent: '#10B981' },
  { id: 'didi', label: 'Didi', emoji: '👩', accent: '#EC4899' },
];

export interface SavedSession {
  memberId: MemberId;
  pin: string;
  serverUrl: string;
  lowDataMode: boolean;
}

const SESSION_KEY = 'family_vc_session_v1';

export const DEFAULT_SERVER_URL = 'https://family-vc.onrender.com';

export async function loadSession(): Promise<SavedSession | null> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedSession;
  } catch {
    return null;
  }
}

export async function saveSession(session: SavedSession): Promise<void> {
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function clearSession(): Promise<void> {
  await AsyncStorage.removeItem(SESSION_KEY);
}
