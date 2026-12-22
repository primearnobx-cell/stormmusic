import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CheckCircle2, Layers, Search, XCircle } from 'lucide-react-native';
import { COLORS } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { BatchDownloadItem } from '../types';

export const AdvanceBatchScreen: React.FC = () => {
  const { backendUrl } = useAuth();
  const { downloadToOffline } = usePlayer();
  const [rawInput, setRawInput] = useState('');
  const [items, setItems] = useState<BatchDownloadItem[]>([]);
  const [running, setRunning] = useState(false);

  const handleBatchDownload = async () => {
    const lines = rawInput
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      Alert.alert('No Songs Entered', 'Enter 1 or more song names (one per line).');
      return;
    }

    const initial: BatchDownloadItem[] = lines.map((query) => ({
      query,
      status: 'queued',
    }));
    setItems(initial);
    setRunning(true);

    let successCount = 0;

    for (let i = 0; i < lines.length; i++) {
      const q = lines[i];
      setItems((prev) =>
        prev.map((it, idx) => (idx === i ? { ...it, status: 'searching' } : it))
      );

      try {
        const res = await fetch(
          `${backendUrl}/api/resolve?q=${encodeURIComponent(q)}`
        );
        const data = await res.json();
        if (!res.ok || !data.track) {
          throw new Error(data.error || 'Not found');
        }

        setItems((prev) =>
          prev.map((it, idx) =>
            idx === i
              ? { ...it, status: 'downloading', title: data.track.title }
              : it
          )
        );

        await downloadToOffline({
          id: data.track.id,
          title: data.track.title,
          artist: data.track.artist,
          album: 'Batch Download',
          durationSeconds: data.track.durationSeconds,
          thumbnail: data.track.thumbnail,
          source: 'ytmusic',
        });

        successCount++;
        setItems((prev) =>
          prev.map((it, idx) => (idx === i ? { ...it, status: 'done' } : it))
        );
      } catch (err: any) {
        setItems((prev) =>
          prev.map((it, idx) =>
            idx === i
              ? { ...it, status: 'error', error: err?.message || 'Failed' }
              : it
          )
        );
      }
    }

    setRunning(false);
    Alert.alert(
      'Batch Complete',
      `Downloaded ${successCount} of ${lines.length} songs to your phone storage.`
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Layers size={18} color={COLORS.primary} />
          <Text style={styles.title}>ADVANCE BATCH DOWNLOADER</Text>
        </View>
        <Text style={styles.sub}>
          Enter 5, 50, or 100+ song names (one per line). Exact or top YT Music results
          will be downloaded automatically to your device storage.
        </Text>

        <TextInput
          style={styles.textarea}
          multiline
          placeholder={'Example:\nBlinding Lights\nStarboy The Weeknd\nKesariya Arijit Singh'}
          placeholderTextColor={COLORS.textDim}
          value={rawInput}
          onChangeText={setRawInput}
          editable={!running}
          textAlignVertical="top"
        />

        <TouchableOpacity
          style={[styles.btn, running && { opacity: 0.7 }]}
          onPress={handleBatchDownload}
          disabled={running}
        >
          {running ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Search size={18} color="#fff" />
          )}
          <Text style={styles.btnText}>
            {running ? 'Searching & Downloading...' : 'Search & Download All'}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={items}
        keyExtractor={(_, idx) => String(idx)}
        contentContainerStyle={{ paddingBottom: 120 }}
        renderItem={({ item }) => (
          <View style={styles.queueItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.queueTitle} numberOfLines={1}>
                {item.title || item.query}
              </Text>
              <Text style={styles.queueSub}>
                {item.status === 'queued' && 'Waiting in queue...'}
                {item.status === 'searching' && 'Searching YT Music...'}
                {item.status === 'downloading' && 'Downloading to storage...'}
                {item.status === 'done' && 'Saved to Offline Library'}
                {item.status === 'error' && `Error: ${item.error}`}
              </Text>
            </View>
            {(item.status === 'searching' || item.status === 'downloading') && (
              <ActivityIndicator size="small" color={COLORS.primary} />
            )}
            {item.status === 'done' && (
              <CheckCircle2 size={20} color={COLORS.success} />
            )}
            {item.status === 'error' && <XCircle size={20} color={COLORS.danger} />}
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  card: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { color: COLORS.accent, fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
  sub: { color: COLORS.textMuted, fontSize: 12, marginTop: 6, marginBottom: 12, lineHeight: 17 },
  textarea: {
    backgroundColor: COLORS.bg,
    borderRadius: 14,
    padding: 12,
    color: '#fff',
    fontSize: 14,
    height: 130,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    marginBottom: 12,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryDark,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  queueItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 10,
  },
  queueTitle: { color: '#fff', fontSize: 14, fontWeight: '700' },
  queueSub: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
});
