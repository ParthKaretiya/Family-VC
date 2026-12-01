import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  AudioSession,
  LiveKitRoom,
  VideoTrack,
  isTrackReference,
  useLocalParticipant,
  useParticipants,
  useTracks,
  type TrackReferenceOrPlaceholder,
} from '@livekit/react-native';
import {
  ConnectionQuality,
  LocalVideoTrack,
  Track,
  VideoPresets,
} from 'livekit-client';
import { Ionicons } from '@expo/vector-icons';
import { SavedSession } from '../config';
import { ringFamily } from '../api';

interface CallScreenProps {
  token: string;
  livekitUrl: string;
  session: SavedSession;
  onDisconnected: () => void;
}

export function CallScreen({
  token,
  livekitUrl,
  session,
  onDisconnected,
}: CallScreenProps) {
  const [lowData, setLowData] = useState(session.lowDataMode);

  useEffect(() => {
    let active = true;
    const startAudio = async () => {
      await AudioSession.startAudioSession();
      if (active) {
        await AudioSession.selectAudioOutput('speaker');
      }
    };
    startAudio();

    return () => {
      active = false;
      AudioSession.stopAudioSession();
    };
  }, []);

  return (
    <LiveKitRoom
      serverUrl={livekitUrl}
      token={token}
      connect={true}
      audio={true}
      video={!lowData}
      options={{
        adaptiveStream: true,
        dynacast: true,
        videoCaptureDefaults: {
          resolution: lowData
            ? VideoPresets.h180.resolution
            : VideoPresets.h540.resolution,
        },
        publishDefaults: {
          simulcast: true,
          videoEncoding: lowData
            ? { maxBitrate: 150_000, maxFramerate: 15 }
            : { maxBitrate: 700_000, maxFramerate: 24 },
        },
      }}
      onDisconnected={onDisconnected}
      onError={(err) => {
        Alert.alert('Connection Issue', err.message);
      }}
    >
      <CallContent
        session={session}
        lowData={lowData}
        onToggleLowData={() => setLowData((v) => !v)}
        onEndCall={onDisconnected}
      />
    </LiveKitRoom>
  );
}

function qualityLabel(q: ConnectionQuality): { text: string; color: string } {
  switch (q) {
    case ConnectionQuality.Excellent:
    case ConnectionQuality.Good:
      return { text: 'Fast', color: '#22C55E' };
    case ConnectionQuality.Poor:
      return { text: 'Weak Net', color: '#F59E0B' };
    case ConnectionQuality.Lost:
      return { text: 'Reconnecting', color: '#EF4444' };
    default:
      return { text: 'Connecting', color: '#94A3B8' };
  }
}

function CallContent({
  session,
  lowData,
  onToggleLowData,
  onEndCall,
}: {
  session: SavedSession;
  lowData: boolean;
  onToggleLowData: () => void;
  onEndCall: () => void;
}) {
  const { localParticipant, isMicrophoneEnabled, isCameraEnabled } =
    useLocalParticipant();
  const participants = useParticipants();
  const tracks = useTracks([Track.Source.Camera], { onlySubscribed: false });

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [speakerOn, setSpeakerOn] = useState(true);
  const [ringing, setRinging] = useState(false);

  const remoteTracks = tracks.filter(
    (t) => t.participant.identity !== localParticipant.identity
  );
  const localTrack = tracks.find(
    (t) => t.participant.identity === localParticipant.identity
  );

  const toggleMic = async () => {
    await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
  };

  const toggleCam = async () => {
    await localParticipant.setCameraEnabled(!isCameraEnabled);
  };

  const flipCamera = async () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    const pub = localParticipant.getTrackPublication(Track.Source.Camera);
    const track = pub?.track as LocalVideoTrack | undefined;
    if (track) {
      await track.restartTrack({ facingMode: next });
      setFacingMode(next);
    }
  };

  const toggleSpeaker = async () => {
    const next = !speakerOn;
    await AudioSession.selectAudioOutput(next ? 'speaker' : 'earpiece');
    setSpeakerOn(next);
  };

  const handleRing = async () => {
    setRinging(true);
    try {
      await ringFamily(session.serverUrl, session.memberId, session.pin, 'all');
    } catch {
      // Ignore ring errors mid-call
    } finally {
      setRinging(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Top status bar */}
      <View style={styles.topBar}>
        <Text style={styles.topTitle}>
          Family Call ({participants.length}/3)
        </Text>
        <Pressable
          onPress={onToggleLowData}
          style={[styles.modePill, lowData && styles.modePillActive]}
        >
          <Ionicons
            name="cellular"
            size={14}
            color={lowData ? '#0B1120' : '#CBD5E1'}
          />
          <Text style={[styles.modePillText, lowData && styles.modePillTextActive]}>
            {lowData ? 'Low-Data ON' : 'Low-Data'}
          </Text>
        </Pressable>
      </View>

      {/* Main remote video grid */}
      <View style={styles.grid}>
        {remoteTracks.length === 0 ? (
          <View style={styles.waitingCard}>
            <Text style={styles.waitingEmoji}>📞</Text>
            <Text style={styles.waitingTitle}>Waiting for Papa & Didi...</Text>
            <Text style={styles.waitingSub}>
              Audio is live. Tap below to ring their phones.
            </Text>
            <Pressable
              onPress={handleRing}
              disabled={ringing}
              style={styles.ringBtn}
            >
              <Ionicons name="notifications" size={18} color="#FFFFFF" />
              <Text style={styles.ringBtnText}>
                {ringing ? 'Ringing...' : 'Ring Family Now'}
              </Text>
            </Pressable>
          </View>
        ) : (
          remoteTracks.map((trackRef) => (
            <ParticipantTile key={trackRef.participant.identity} trackRef={trackRef} />
          ))
        )}
      </View>

      {/* Local PiP preview */}
      {localTrack && (
        <View style={styles.pipContainer}>
          {isTrackReference(localTrack) && isCameraEnabled ? (
            <VideoTrack
              trackRef={localTrack}
              style={styles.pipVideo}
              mirror={facingMode === 'user'}
            />
          ) : (
            <View style={styles.pipOff}>
              <Ionicons name="videocam-off" size={24} color="#94A3B8" />
            </View>
          )}
          <Text style={styles.pipLabel}>You</Text>
        </View>
      )}

      {/* Bottom control bar */}
      <View style={styles.controls}>
        <ControlButton
          icon={isMicrophoneEnabled ? 'mic' : 'mic-off'}
          active={!isMicrophoneEnabled}
          onPress={toggleMic}
        />
        <ControlButton
          icon={isCameraEnabled ? 'videocam' : 'videocam-off'}
          active={!isCameraEnabled}
          onPress={toggleCam}
        />
        <ControlButton
          icon="camera-reverse"
          onPress={flipCamera}
        />
        <ControlButton
          icon={speakerOn ? 'volume-high' : 'ear'}
          active={!speakerOn}
          onPress={toggleSpeaker}
        />
        <Pressable onPress={onEndCall} style={styles.endBtn}>
          <Ionicons name="call" size={26} color="#FFFFFF" style={{ transform: [{ rotate: '135deg' }] }} />
        </Pressable>
      </View>
    </View>
  );
}

function ParticipantTile({ trackRef }: { trackRef: TrackReferenceOrPlaceholder }) {
  const { participant } = trackRef;
  const q = qualityLabel(participant.connectionQuality);
  const hasVideo =
    isTrackReference(trackRef) &&
    trackRef.publication &&
    !trackRef.publication.isMuted;

  return (
    <View style={styles.tile}>
      {hasVideo ? (
        <VideoTrack trackRef={trackRef} style={styles.tileVideo} />
      ) : (
        <View style={styles.tileAudioOnly}>
          <Text style={styles.tileAvatar}>
            {(participant.name || participant.identity).slice(0, 1).toUpperCase()}
          </Text>
          <Text style={styles.tileAudioText}>Camera Off (Audio Active)</Text>
        </View>
      )}

      <View style={styles.tileOverlay}>
        <Text style={styles.tileName}>
          {participant.name || participant.identity}
        </Text>
        <View style={[styles.qBadge, { borderColor: q.color }]}>
          <View style={[styles.qDot, { backgroundColor: q.color }]} />
          <Text style={[styles.qText, { color: q.color }]}>{q.text}</Text>
        </View>
      </View>
    </View>
  );
}

function ControlButton({
  icon,
  active,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.ctrlBtn, active && styles.ctrlBtnActive]}
    >
      <Ionicons name={icon} size={24} color={active ? '#0B1120' : '#F8FAFC'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
    paddingTop: 44,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  topTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  modePillActive: {
    backgroundColor: '#F59E0B',
  },
  modePillText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '700',
  },
  modePillTextActive: {
    color: '#0B1120',
  },
  grid: {
    flex: 1,
    gap: 8,
    paddingHorizontal: 8,
  },
  tile: {
    flex: 1,
    backgroundColor: '#0F172A',
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  tileVideo: {
    width: '100%',
    height: '100%',
  },
  tileAudioOnly: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  tileAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#1E293B',
    color: '#F8FAFC',
    fontSize: 30,
    fontWeight: '800',
    textAlign: 'center',
    textAlignVertical: 'center',
  },
  tileAudioText: {
    color: '#94A3B8',
    fontSize: 13,
  },
  tileOverlay: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tileName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    backgroundColor: 'rgba(2, 6, 23, 0.65)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  qBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(2, 6, 23, 0.75)',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  qDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  qText: {
    fontSize: 11,
    fontWeight: '700',
  },
  waitingCard: {
    flex: 1,
    backgroundColor: '#0F172A',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  waitingEmoji: {
    fontSize: 44,
    marginBottom: 12,
  },
  waitingTitle: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: '800',
  },
  waitingSub: {
    color: '#94A3B8',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  ringBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#22C55E',
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 14,
  },
  ringBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  pipContainer: {
    position: 'absolute',
    right: 16,
    bottom: 112,
    width: 108,
    height: 152,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#334155',
    backgroundColor: '#0F172A',
  },
  pipVideo: {
    width: '100%',
    height: '100%',
  },
  pipOff: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pipLabel: {
    position: 'absolute',
    bottom: 4,
    left: 6,
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: 'rgba(2, 6, 23, 0.7)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 12,
    backgroundColor: '#0B1120',
  },
  ctrlBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ctrlBtnActive: {
    backgroundColor: '#F8FAFC',
  },
  endBtn: {
    width: 58,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
