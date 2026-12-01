import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  DEFAULT_SERVER_URL,
  FAMILY_MEMBERS,
  MemberId,
  SavedSession,
} from '../config';
import { fetchCallToken } from '../api';

interface LoginScreenProps {
  initialSession?: SavedSession | null;
  onSaveSession: (session: SavedSession) => Promise<void>;
}

export function LoginScreen({ initialSession, onSaveSession }: LoginScreenProps) {
  const [selectedMember, setSelectedMember] = useState<MemberId>(
    initialSession?.memberId ?? 'me'
  );
  const [pin, setPin] = useState(initialSession?.pin ?? '1234');
  const [serverUrl, setServerUrl] = useState(
    initialSession?.serverUrl ?? DEFAULT_SERVER_URL
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleContinue = async () => {
    setError(null);
    if (!serverUrl.trim()) {
      setError('Please enter your server URL.');
      return;
    }
    if (!pin.trim()) {
      setError('Please enter your family PIN.');
      return;
    }

    setLoading(true);
    try {
      await fetchCallToken(serverUrl, selectedMember, pin);
      await onSaveSession({
        memberId: selectedMember,
        pin: pin.trim(),
        serverUrl: serverUrl.trim(),
        lowDataMode: initialSession?.lowDataMode ?? false,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not connect to server.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Family VC</Text>
        <Text style={styles.subtitle}>
          Private, fast video calls for Me, Papa & Didi
        </Text>

        <Text style={styles.sectionLabel}>Who is using this phone?</Text>
        <View style={styles.memberRow}>
          {FAMILY_MEMBERS.map((member) => {
            const active = selectedMember === member.id;
            return (
              <Pressable
                key={member.id}
                onPress={() => setSelectedMember(member.id)}
                style={[
                  styles.memberCard,
                  active && {
                    borderColor: member.accent,
                    backgroundColor: '#1E293B',
                  },
                ]}
              >
                <Text style={styles.memberEmoji}>{member.emoji}</Text>
                <Text style={styles.memberName}>{member.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>Family PIN</Text>
        <TextInput
          value={pin}
          onChangeText={setPin}
          placeholder="Enter shared family PIN"
          placeholderTextColor="#64748B"
          keyboardType="number-pad"
          secureTextEntry
          style={styles.input}
        />

        <Text style={styles.sectionLabel}>Server URL</Text>
        <TextInput
          value={serverUrl}
          onChangeText={setServerUrl}
          placeholder="https://your-family-server.onrender.com"
          placeholderTextColor="#64748B"
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
        />
        <Text style={styles.hint}>
          Use your Render/Railway URL for calling anywhere, or local IP (e.g.
          http://192.168.1.5:3000) on home Wi-Fi.
        </Text>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <Pressable
          onPress={handleContinue}
          disabled={loading}
          style={({ pressed }) => [
            styles.primaryBtn,
            pressed && styles.pressed,
            loading && styles.disabled,
          ]}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryBtnText}>Verify & Save</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1120',
  },
  scrollContent: {
    padding: 24,
    paddingTop: 64,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#F8FAFC',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 32,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#CBD5E1',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 10,
    marginTop: 16,
  },
  memberRow: {
    flexDirection: 'row',
    gap: 12,
  },
  memberCard: {
    flex: 1,
    backgroundColor: '#111827',
    borderWidth: 2,
    borderColor: '#1F2937',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
  },
  memberEmoji: {
    fontSize: 30,
    marginBottom: 6,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  input: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: '#F8FAFC',
    fontSize: 16,
  },
  hint: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 6,
    lineHeight: 17,
  },
  errorText: {
    color: '#F87171',
    marginTop: 16,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  primaryBtn: {
    marginTop: 28,
    backgroundColor: '#22C55E',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.6,
  },
});
