import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FAMILY_MEMBERS, SavedSession } from '../config';
import { ringFamily } from '../api';

interface HomeScreenProps {
  session: SavedSession;
  joining: boolean;
  onJoinCall: () => void;
  onToggleLowData: (value: boolean) => void;
  onSwitchProfile: () => void;
}

export function HomeScreen({
  session,
  joining,
  onJoinCall,
  onToggleLowData,
  onSwitchProfile,
}: HomeScreenProps) {
  const [ringing, setRinging] = useState(false);

  const currentMember =
    FAMILY_MEMBERS.find((m) => m.id === session.memberId) ?? FAMILY_MEMBERS[0];
  const otherMembers = FAMILY_MEMBERS.filter((m) => m.id !== session.memberId);

  const handleRing = async (target: 'all' | 'me' | 'papa' | 'didi') => {
    setRinging(true);
    try {
      const res = await ringFamily(
        session.serverUrl,
        session.memberId,
        session.pin,
        target
      );
      if (res.sent === 0) {
        Alert.alert(
          'No Phones Registered Yet',
          'Open the app on Papa/Didi phones once so they can receive call rings.'
        );
      } else {
        Alert.alert('Ringing!', 'Notification sent to join the call.');
      }
    } catch (err) {
      Alert.alert(
        'Ring Failed',
        err instanceof Error ? err.message : 'Could not reach server.'
      );
    } finally {
      setRinging(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.profileBadge}>
          <Text style={styles.profileEmoji}>{currentMember.emoji}</Text>
          <View>
            <Text style={styles.profileLabel}>Signed in as</Text>
            <Text style={styles.profileName}>{currentMember.label}</Text>
          </View>
        </View>
        <Pressable onPress={onSwitchProfile} style={styles.switchBtn}>
          <Text style={styles.switchBtnText}>Settings</Text>
        </Pressable>
      </View>

      <View style={styles.centerCard}>
        <Text style={styles.roomTitle}>Family Room</Text>
        <Text style={styles.roomSubtitle}>
          Ultra-fast adaptive video • Me, Papa & Didi
        </Text>

        <Pressable
          onPress={onJoinCall}
          disabled={joining}
          style={({ pressed }) => [
            styles.callButton,
            pressed && styles.pressed,
            joining && styles.disabled,
          ]}
        >
          {joining ? (
            <ActivityIndicator color="#FFFFFF" size="large" />
          ) : (
            <>
              <Ionicons name="videocam" size={30} color="#FFFFFF" />
              <Text style={styles.callButtonText}>Join Video Call</Text>
            </>
          )}
        </Pressable>

        <View style={styles.ringRow}>
          <Pressable
            onPress={() => handleRing('all')}
            disabled={ringing}
            style={({ pressed }) => [styles.ringAllBtn, pressed && styles.pressed]}
          >
            <Ionicons name="notifications" size={18} color="#F8FAFC" />
            <Text style={styles.ringBtnText}>
              {ringing
                ? 'Ringing...'
                : `Ring ${otherMembers.map((m) => m.label).join(' & ')}`}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.lowDataCard}>
        <View style={styles.lowDataInfo}>
          <Text style={styles.lowDataTitle}>Low-Data / Weak Network Mode</Text>
          <Text style={styles.lowDataDesc}>
            Saves mobile data and prevents lag when 4G signal is weak.
          </Text>
        </View>
        <Switch
          value={session.lowDataMode}
          onValueChange={onToggleLowData}
          trackColor={{ false: '#334155', true: '#22C55E' }}
          thumbColor="#F8FAFC"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1120',
    padding: 20,
    paddingTop: 56,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  profileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  profileEmoji: {
    fontSize: 32,
  },
  profileLabel: {
    fontSize: 12,
    color: '#94A3B8',
  },
  profileName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  switchBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  switchBtnText: {
    color: '#CBD5E1',
    fontWeight: '600',
    fontSize: 13,
  },
  centerCard: {
    backgroundColor: '#111827',
    borderRadius: 24,
    padding: 26,
    borderWidth: 1,
    borderColor: '#1F2937',
    alignItems: 'center',
  },
  roomTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  roomSubtitle: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 6,
    marginBottom: 28,
    textAlign: 'center',
  },
  callButton: {
    width: '100%',
    backgroundColor: '#22C55E',
    borderRadius: 18,
    paddingVertical: 18,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  callButtonText: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
  },
  ringRow: {
    width: '100%',
    marginTop: 14,
  },
  ringAllBtn: {
    width: '100%',
    backgroundColor: '#1E293B',
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  ringBtnText: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
  },
  lowDataCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1F2937',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  lowDataInfo: {
    flex: 1,
    paddingRight: 12,
  },
  lowDataTitle: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
  },
  lowDataDesc: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 3,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.6,
  },
});
