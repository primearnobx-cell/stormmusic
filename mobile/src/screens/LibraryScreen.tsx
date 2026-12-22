import React from 'react';
import {
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { FolderPlus, Music2, Play, Trash2 } from 'lucide-react-native';
import { COLORS } from '../config/constants';
import { usePlayer } from '../context/PlayerContext';

export const LibraryScreen: React.FC = () => {
  const { library, currentTrack, playTrack, importLocalFiles, removeTrack } =
    usePlayer();

  const handleImport = async () => {
    try {
      const count = await importLocalFiles();
      if (count > 0) {
        Alert.alert('Imported', `Added ${count} local song(s) to STORM MUSIC.`);
      }
    } catch (err: any) {
      Alert.alert('Import Failed', err?.message || 'Could not import audio files.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.heading}>OFFLINE LIBRARY</Text>
          <Text style={styles.count}>{library.length} saved track(s)</Text>
        </View>
        <TouchableOpacity style={styles.importBtn} onPress={handleImport}>
          <FolderPlus size={16} color="#fff" />
          <Text style={styles.importText}>Import Local</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={library}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 120 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Music2 size={42} color={COLORS.textDim} />
            <Text style={styles.emptyTitle}>No Offline Songs Yet</Text>
            <Text style={styles.emptySub}>
              Download songs from the Portal / Advance tab, or tap "Import Local" to add
              music already saved on your phone.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const active = currentTrack?.id === item.id;
          return (
            <TouchableOpacity
              style={[styles.card, active && styles.cardActive]}
              onPress={() => playTrack(item, library)}
            >
              {item.thumbnail ? (
                <Image source={{ uri: item.thumbnail }} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.thumbPlaceholder]}>
                  <Music2 size={22} color={COLORS.primary} />
                </View>
              )}
              <View style={styles.info}>
                <Text style={styles.title} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.artist} numberOfLines={1}>
                  {item.artist} • {item.source.toUpperCase()}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.playBadge}
                onPress={() => playTrack(item, library)}
              >
                <Play size={16} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.delBtn}
                onPress={() => removeTrack(item.id)}
              >
                <Trash2 size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  heading: { color: '#fff', fontSize: 16, fontWeight: '900', letterSpacing: 1.2 },
  count: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  importBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  importText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  empty: { alignItems: 'center', padding: 40, marginTop: 30 },
  emptyTitle: { color: '#fff', fontSize: 16, fontWeight: '700', marginTop: 12 },
  emptySub: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 10,
  },
  cardActive: { borderColor: COLORS.primary },
  thumb: { width: 50, height: 50, borderRadius: 12 },
  thumbPlaceholder: {
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1 },
  title: { color: '#fff', fontSize: 14, fontWeight: '700' },
  artist: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  playBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  delBtn: { padding: 6 },
});
