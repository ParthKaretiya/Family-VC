import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import {
  SavedSession,
  loadSession,
  saveSession,
} from './src/config';
import { fetchCallToken, registerPushToken } from './src/api';
import { setupIncomingCallNotifications } from './src/notifications';
import { LoginScreen } from './src/components/LoginScreen';
import { HomeScreen } from './src/components/HomeScreen';
import { CallScreen } from './src/components/CallScreen';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState<SavedSession | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [joining, setJoining] = useState(false);
  const [activeCall, setActiveCall] = useState<{
    token: string;
    livekitUrl: string;
  } | null>(null);

  useEffect(() => {
    loadSession().then((saved) => {
      setSession(saved);
      setBooting(false);
    });
  }, []);

  useEffect(() => {
    if (!session) return;
    setupIncomingCallNotifications().then((pushToken) => {
      if (pushToken) {
        registerPushToken(
          session.serverUrl,
          session.memberId,
          session.pin,
          pushToken
        ).catch(() => {});
      }
    });
  }, [session?.memberId, session?.serverUrl, session?.pin]);

  // If user taps an incoming call notification, join immediately
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((resp) => {
      const data = resp.notification.request.content.data;
      if (data?.type === 'incoming_call' && session && !activeCall) {
        handleJoinCall(session);
      }
    });
    return () => sub.remove();
  }, [session, activeCall]);

  const handleSaveSession = async (next: SavedSession) => {
    await saveSession(next);
    setSession(next);
    setEditingProfile(false);
  };

  const handleToggleLowData = async (value: boolean) => {
    if (!session) return;
    const next = { ...session, lowDataMode: value };
    await saveSession(next);
    setSession(next);
  };

  const handleJoinCall = async (targetSession: SavedSession | null = session) => {
    if (!targetSession) return;
    setJoining(true);
    try {
      const data = await fetchCallToken(
        targetSession.serverUrl,
        targetSession.memberId,
        targetSession.pin
      );
      setActiveCall({
        token: data.token,
        livekitUrl: data.livekitUrl,
      });
    } catch (err) {
      Alert.alert(
        'Cannot Join Call',
        err instanceof Error ? err.message : 'Check your server URL and PIN.'
      );
    } finally {
      setJoining(false);
    }
  };

  if (booting) {
    return (
      <View style={styles.loader}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#22C55E" />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      {activeCall && session ? (
        <CallScreen
          token={activeCall.token}
          livekitUrl={activeCall.livekitUrl}
          session={session}
          onDisconnected={() => setActiveCall(null)}
        />
      ) : !session || editingProfile ? (
        <LoginScreen
          initialSession={session}
          onSaveSession={handleSaveSession}
        />
      ) : (
        <HomeScreen
          session={session}
          joining={joining}
          onJoinCall={() => handleJoinCall(session)}
          onToggleLowData={handleToggleLowData}
          onSwitchProfile={() => setEditingProfile(true)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B1120',
  },
  loader: {
    flex: 1,
    backgroundColor: '#0B1120',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
