import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Download, Play, Search, Sparkles } from 'lucide-react-native';
import { COLORS } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { Track } from '../types';

interface SearchResult {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: string;
  durationSeconds: number;
  thumbnail: string;
}

export const HomePortalScreen: React.FC = () => {
  const { backendUrl } = useAuth();
  const { playTrack, downloadToOffline } = usePlayer();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'music' | 'video'>('music');
  const [loading, setLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResult[]>([]);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(
        `${backendUrl}/api/search?q=${encodeURIComponent(query.trim())}&mode=${mode}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Search failed');
      setResults(data.results || []);
    } catch (err: any) {
      Alert.alert(
        'Connection Error',
        `${err?.message || 'Cannot reach backend'}\n\nMake sure STORM MUSIC backend is running at:\n${backendUrl}`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleStream = async (item: SearchResult) => {
    const streamTrack: Track = {
      id: item.id,
      title: item.title,
      artist: item.artist,
      album: item.album,
      duration: item.duration,
      durationSeconds: item.durationSeconds,
      thumbnail: item.thumbnail,
      uri: `${backendUrl}/api/stream?id=${encodeURIComponent(item.id)}`,
      isLocal: false,
      source: mode === 'music' ? 'ytmusic' : 'youtube',
      addedAt: Date.now(),
    };
    await playTrack(streamTrack, [streamTrack]);
  };

  const handleDownload = async (item: SearchResult) => {
    setDownloadingId(item.id);
    try {
      await downloadToOffline({
        id: item.id,
        title: item.title,
        artist: item.artist,
        album: item.album,
        duration: item.duration,
        durationSeconds: item.durationSeconds,
        thumbnail: item.thumbnail,
        source: mode === 'music' ? 'ytmusic' : 'youtube',
      });
      Alert.alert('Saved Offline', `"${item.title}" downloaded to your device storage!`);
    } catch (err: any) {
      Alert.alert('Download Failed', err?.message || 'Could not download song.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.portalBanner}>
        <View style={styles.bannerTitleRow}>
          <Sparkles size={16} color={COLORS.primary} />
          <Text style={styles.bannerTitle}>YT / YT MUSIC PORTAL</Text>
        </View>
        <Text style={styles.bannerSub}>
          Search any song or paste a YouTube / YT Music link to stream or save offline
        </Text>

        <View style={styles.modeRow}>
          <TouchableOpacity
            style={[styles.modeBtn, mode === 'music' && styles.modeBtnActive]}
            onPress={() => setMode('music')}
          >
            <Text style={[styles.modeText, mode === 'music' && styles.modeTextActive]}>
              YT Music
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeBtn, mode === 'video' && styles.modeBtnActive]}
            onPress={() => setMode('video')}
          >
            <Text style={[styles.modeText, mode === 'video' && styles.modeTextActive]}>
              YouTube
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchBar}>
          <Search size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Song name or YouTube URL..."
            placeholderTextColor={COLORS.textDim}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          <TouchableOpacity style={styles.goBtn} onPress={handleSearch}>
            <Text style={styles.goText}>Search</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Searching {mode === 'music' ? 'YT Music' : 'YouTube'}...</Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 120 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>
                Search a track above to stream or download in high quality.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.trackCard}>
              <Image source={{ uri: item.thumbnail }} style={styles.thumb} />
              <View style={styles.trackInfo}>
                <Text style={styles.trackTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.trackArtist} numberOfLines={1}>
                  {item.artist} • {item.duration}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.actionIcon}
                onPress={() => handleStream(item)}
              >
                <Play size={18} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionIcon, styles.dlIcon]}
                onPress={() => handleDownload(item)}
                disabled={downloadingId === item.id}
              >
                {downloadingId === item.id ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Download size={18} color="#fff" />
                )}
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  portalBanner: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  bannerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bannerTitle: { color: COLORS.accent, fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
  bannerSub: { color: COLORS.textMuted, fontSize: 12, marginTop: 4, marginBottom: 12 },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  modeBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  modeBtnActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primary,
  },
  modeText: { color: COLORS.textMuted, fontSize: 12, fontWeight: '700' },
  modeTextActive: { color: '#fff' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderRadius: 14,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 8,
  },
  searchInput: { flex: 1, color: '#fff', fontSize: 14 },
  goBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  goText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { color: COLORS.textMuted, fontSize: 13 },
  empty: { padding: 36, alignItems: 'center' },
  emptyText: { color: COLORS.textDim, textAlign: 'center', fontSize: 13 },
  trackCard: {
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
  thumb: { width: 52, height: 52, borderRadius: 10, backgroundColor: '#111' },
  trackInfo: { flex: 1 },
  trackTitle: { color: '#fff', fontSize: 14, fontWeight: '700' },
  trackArtist: { color: COLORS.textMuted, fontSize: 12, marginTop: 3 },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dlIcon: { backgroundColor: COLORS.primaryDark },
});
