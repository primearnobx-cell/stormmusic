import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Audio, AVPlaybackStatus } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as DocumentPicker from 'expo-document-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { Track } from '../types';
import { useAuth } from './AuthContext';

interface PlayerContextValue {
  library: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  positionMillis: number;
  durationMillis: number;
  sleepMinutesLeft: number | null;
  playTrack: (track: Track, queueList?: Track[]) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  seekTo: (millis: number) => Promise<void>;
  playNext: () => Promise<void>;
  playPrev: () => Promise<void>;
  setSleepTimer: (minutes: number | null) => void;
  downloadToOffline: (track: Omit<Track, 'uri' | 'isLocal' | 'addedAt'>) => Promise<Track>;
  importLocalFiles: () => Promise<number>;
  removeTrack: (id: string) => Promise<void>;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

const LIBRARY_STORAGE_KEY = '@storm_music_offline_library';
const MUSIC_DIR = `${FileSystem.documentDirectory || ''}storm_music/`;

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { backendUrl } = useAuth();
  const [library, setLibrary] = useState<Track[]>([]);
  const [queue, setQueue] = useState<Track[]>([]);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMillis, setPositionMillis] = useState(0);
  const [durationMillis, setDurationMillis] = useState(0);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);

  const soundRef = useRef<Audio.Sound | null>(null);

  // Configure background audio playback on mount
  useEffect(() => {
    Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    }).catch((e) => console.warn('AudioMode error:', e));

    loadLibrary();

    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
      }
    };
  }, []);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepSecondsLeft === null) return;
    if (sleepSecondsLeft <= 0) {
      if (soundRef.current) {
        soundRef.current.pauseAsync().catch(() => {});
      }
      setIsPlaying(false);
      setSleepSecondsLeft(null);
      return;
    }

    const timer = setTimeout(() => {
      setSleepSecondsLeft((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => clearTimeout(timer);
  }, [sleepSecondsLeft]);

  const loadLibrary = async () => {
    try {
      const raw = await AsyncStorage.getItem(LIBRARY_STORAGE_KEY);
      if (raw) {
        setLibrary(JSON.parse(raw));
      }
    } catch (e) {
      console.warn('Failed to load offline library:', e);
    }
  };

  const saveLibrary = async (updated: Track[]) => {
    setLibrary(updated);
    await AsyncStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(updated));
  };

  const onPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;
    setIsPlaying(status.isPlaying);
    setPositionMillis(status.positionMillis || 0);
    setDurationMillis(status.durationMillis || 0);
    if (status.didJustFinish) {
      playNext();
    }
  };

  const playTrack = async (track: Track, queueList?: Track[]) => {
    try {
      if (queueList) setQueue(queueList);
      else if (queue.length === 0) setQueue(library);

      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      setCurrentTrack(track);
      const { sound } = await Audio.Sound.createAsync(
        { uri: track.uri },
        { shouldPlay: true },
        onPlaybackStatusUpdate
      );
      soundRef.current = sound;
      setIsPlaying(true);
    } catch (err) {
      console.error('Play error:', err);
      throw err;
    }
  };

  const togglePlayPause = async () => {
    if (!soundRef.current) return;
    if (isPlaying) {
      await soundRef.current.pauseAsync();
    } else {
      await soundRef.current.playAsync();
    }
  };

  const seekTo = async (millis: number) => {
    if (!soundRef.current) return;
    await soundRef.current.setPositionAsync(millis);
  };

  const playNext = async () => {
    const activeList = queue.length > 0 ? queue : library;
    if (!currentTrack || activeList.length === 0) return;
    const idx = activeList.findIndex((t) => t.id === currentTrack.id);
    const nextTrack = activeList[(idx + 1) % activeList.length];
    if (nextTrack) await playTrack(nextTrack, activeList);
  };

  const playPrev = async () => {
    const activeList = queue.length > 0 ? queue : library;
    if (!currentTrack || activeList.length === 0) return;
    const idx = activeList.findIndex((t) => t.id === currentTrack.id);
    const prevIdx = (idx - 1 + activeList.length) % activeList.length;
    const prevTrack = activeList[prevIdx];
    if (prevTrack) await playTrack(prevTrack, activeList);
  };

  const setSleepTimer = (minutes: number | null) => {
    if (minutes === null || minutes <= 0) {
      setSleepSecondsLeft(null);
    } else {
      setSleepSecondsLeft(Math.round(minutes * 60));
    }
  };

  const ensureDirExists = async () => {
    if (Platform.OS === 'web') return;
    const info = await FileSystem.getInfoAsync(MUSIC_DIR);
    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(MUSIC_DIR, { intermediates: true });
    }
  };

  const downloadToOffline = async (
    meta: Omit<Track, 'uri' | 'isLocal' | 'addedAt'>
  ): Promise<Track> => {
    await ensureDirExists();
    const safeName = `${meta.id}_${meta.title.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40)}.m4a`;
    const downloadUrl = `${backendUrl}/api/download?id=${encodeURIComponent(meta.id)}`;
    const destUri = `${MUSIC_DIR}${safeName}`;

    if (Platform.OS === 'web') {
      const webTrack: Track = {
        ...meta,
        uri: `${backendUrl}/api/stream?id=${encodeURIComponent(meta.id)}`,
        isLocal: true,
        addedAt: Date.now(),
      };
      const updated = [webTrack, ...library.filter((t) => t.id !== meta.id)];
      await saveLibrary(updated);
      return webTrack;
    }

    const res = await FileSystem.downloadAsync(downloadUrl, destUri);
    if (res.status !== 200) {
      throw new Error(`Download failed with status ${res.status}`);
    }

    // Also save to phone Media Library / Music storage if permission granted
    try {
      const perm = await MediaLibrary.requestPermissionsAsync();
      if (perm.granted) {
        await MediaLibrary.saveToLibraryAsync(res.uri);
      }
    } catch (e) {
      console.warn('MediaLibrary save skipped:', e);
    }

    const savedTrack: Track = {
      ...meta,
      uri: res.uri,
      isLocal: true,
      addedAt: Date.now(),
    };

    const updated = [savedTrack, ...library.filter((t) => t.id !== meta.id)];
    await saveLibrary(updated);
    return savedTrack;
  };

  const importLocalFiles = async (): Promise<number> => {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'audio/*',
      multiple: true,
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets) return 0;

    await ensureDirExists();
    const imported: Track[] = [];

    for (const asset of result.assets) {
      const id = `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      let finalUri = asset.uri;

      if (Platform.OS !== 'web') {
        const cleanFile = asset.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const dest = `${MUSIC_DIR}${id}_${cleanFile}`;
        await FileSystem.copyAsync({ from: asset.uri, to: dest });
        finalUri = dest;
      }

      imported.push({
        id,
        title: asset.name.replace(/\.[^/.]+$/, ''),
        artist: 'Local Device File',
        album: 'Imported',
        uri: finalUri,
        isLocal: true,
        source: 'local',
        addedAt: Date.now(),
      });
    }

    if (imported.length > 0) {
      await saveLibrary([...imported, ...library]);
    }
    return imported.length;
  };

  const removeTrack = async (id: string) => {
    const target = library.find((t) => t.id === id);
    if (target && Platform.OS !== 'web' && target.uri.startsWith(MUSIC_DIR)) {
      await FileSystem.deleteAsync(target.uri, { idempotent: true }).catch(() => {});
    }
    await saveLibrary(library.filter((t) => t.id !== id));
  };

  const sleepMinutesLeft =
    sleepSecondsLeft !== null ? Math.ceil(sleepSecondsLeft / 60) : null;

  return (
    <PlayerContext.Provider
      value={{
        library,
        currentTrack,
        isPlaying,
        positionMillis,
        durationMillis,
        sleepMinutesLeft,
        playTrack,
        togglePlayPause,
        seekTo,
        playNext,
        playPrev,
        setSleepTimer,
        downloadToOffline,
        importLocalFiles,
        removeTrack,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider');
  return ctx;
};
