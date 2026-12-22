import React, { useState } from 'react';
import {
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ChevronDown,
  Clock,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from 'lucide-react-native';
import { COLORS } from '../config/constants';
import { usePlayer } from '../context/PlayerContext';

interface PlayerModalProps {
  visible: boolean;
  onClose: () => void;
}

function formatMs(ms: number) {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${String(sec).padStart(2, '0')}`;
}

export const PlayerModal: React.FC<PlayerModalProps> = ({ visible, onClose }) => {
  const {
    currentTrack,
    isPlaying,
    positionMillis,
    durationMillis,
    sleepMinutesLeft,
    togglePlayPause,
    playNext,
    playPrev,
    seekTo,
    setSleepTimer,
  } = usePlayer();
  const [showSleepPicker, setShowSleepPicker] = useState(false);

  if (!currentTrack) return null;

  const progress = durationMillis > 0 ? positionMillis / durationMillis : 0;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <LinearGradient colors={['#120824', '#05050A', '#05050A']} style={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
            <ChevronDown size={26} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.topLabel}>NOW PLAYING • BACKGROUND ON</Text>
          <TouchableOpacity
            onPress={() => setShowSleepPicker(!showSleepPicker)}
            style={styles.iconBtn}
          >
            <Clock
              size={22}
              color={sleepMinutesLeft ? COLORS.cyan : '#fff'}
            />
          </TouchableOpacity>
        </View>

        {sleepMinutesLeft !== null && (
          <View style={styles.sleepBadge}>
            <Text style={styles.sleepBadgeText}>
              Sleep Timer: {sleepMinutesLeft} min remaining
            </Text>
          </View>
        )}

        <View style={styles.artWrap}>
          {currentTrack.thumbnail ? (
            <Image source={{ uri: currentTrack.thumbnail }} style={styles.art} />
          ) : (
            <View style={[styles.art, styles.artFallback]}>
              <Music2 size={72} color={COLORS.primary} />
            </View>
          )}
        </View>

        <View style={styles.meta}>
          <Text style={styles.title} numberOfLines={1}>
            {currentTrack.title}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>
            {currentTrack.artist}
          </Text>
        </View>

        <View style={styles.progressSection}>
          <TouchableOpacity
            activeOpacity={0.9}
            style={styles.progressTrack}
            onPress={(e) => {
              if (durationMillis <= 0) return;
              const ratio = Math.max(0, Math.min(1, e.nativeEvent.locationX / 320));
              seekTo(ratio * durationMillis);
            }}
          >
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </TouchableOpacity>
          <View style={styles.timeRow}>
            <Text style={styles.timeText}>{formatMs(positionMillis)}</Text>
            <Text style={styles.timeText}>{formatMs(durationMillis)}</Text>
          </View>
        </View>

        <View style={styles.controls}>
          <TouchableOpacity onPress={playPrev} style={styles.ctrlBtn}>
            <SkipBack size={30} color="#fff" />
          </TouchableOpacity>

          <TouchableOpacity onPress={togglePlayPause} style={styles.playBtn}>
            {isPlaying ? (
              <Pause size={32} color="#fff" />
            ) : (
              <Play size={32} color="#fff" />
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={playNext} style={styles.ctrlBtn}>
            <SkipForward size={30} color="#fff" />
          </TouchableOpacity>
        </View>

        {showSleepPicker && (
          <View style={styles.sleepSheet}>
            <Text style={styles.sleepTitle}>Sleep Timer</Text>
            <View style={styles.sleepGrid}>
              {[5, 15, 30, 45, 60].map((m) => (
                <TouchableOpacity
                  key={m}
                  style={styles.sleepChip}
                  onPress={() => {
                    setSleepTimer(m);
                    setShowSleepPicker(false);
                  }}
                >
                  <Text style={styles.sleepChipText}>{m} min</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={[styles.sleepChip, { borderColor: COLORS.danger }]}
                onPress={() => {
                  setSleepTimer(null);
                  setShowSleepPicker(false);
                }}
              >
                <Text style={[styles.sleepChipText, { color: COLORS.danger }]}>Off</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </LinearGradient>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 48, paddingBottom: 32 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: { padding: 8 },
  topLabel: { color: COLORS.accent, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  sleepBadge: {
    alignSelf: 'center',
    backgroundColor: 'rgba(34, 211, 238, 0.14)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 8,
  },
  sleepBadgeText: { color: COLORS.cyan, fontSize: 12, fontWeight: '700' },
  artWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 32,
  },
  art: {
    width: 270,
    height: 270,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  artFallback: {
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: { alignItems: 'center', marginBottom: 24 },
  title: { color: '#fff', fontSize: 22, fontWeight: '900', textAlign: 'center' },
  artist: { color: COLORS.textMuted, fontSize: 15, marginTop: 6 },
  progressSection: { marginBottom: 28 },
  progressTrack: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: COLORS.primary },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  timeText: { color: COLORS.textMuted, fontSize: 12 },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 36,
  },
  ctrlBtn: { padding: 12 },
  playBtn: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 10,
  },
  sleepSheet: {
    marginTop: 22,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sleepTitle: { color: '#fff', fontWeight: '800', fontSize: 14, marginBottom: 12 },
  sleepGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sleepChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sleepChipText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});
