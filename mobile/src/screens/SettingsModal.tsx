import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { addDoc, collection } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  Bug,
  Camera,
  Check,
  Instagram,
  LogOut,
  Server,
  User,
  X,
} from 'lucide-react-native';
import { COLORS, DEVELOPER_INSTAGRAM, DEVELOPER_NAME } from '../config/constants';
import { db, storage } from '../config/firebase';
import { useAuth } from '../context/AuthContext';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ visible, onClose }) => {
  const { profile, daysRemaining, backendUrl, setBackendUrl, updateCustomName, logout } =
    useAuth();

  const [nameInput, setNameInput] = useState(profile?.displayName || '');
  const [serverInput, setServerInput] = useState(backendUrl);
  const [bugDesc, setBugDesc] = useState('');
  const [screenshotUri, setScreenshotUri] = useState<string | null>(null);
  const [submittingBug, setSubmittingBug] = useState(false);

  const handleSaveName = async () => {
    if (!nameInput.trim()) return;
    await updateCustomName(nameInput);
    Alert.alert('Profile Updated', 'Your custom name has been saved.');
  };

  const handleSaveServer = async () => {
    await setBackendUrl(serverInput);
    Alert.alert('Server Updated', `Backend URL set to:\n${serverInput}`);
  };

  const pickScreenshot = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.6,
    });
    if (!res.canceled && res.assets[0]) {
      setScreenshotUri(res.assets[0].uri);
    }
  };

  const handleSubmitBug = async () => {
    if (!profile) return;
    if (!bugDesc.trim()) {
      Alert.alert('Describe Bug', 'Please describe the issue before submitting.');
      return;
    }

    setSubmittingBug(true);
    try {
      let screenshotUrl = '';
      if (screenshotUri) {
        const resp = await fetch(screenshotUri);
        const blob = await resp.blob();
        const storageRef = ref(
          storage,
          `bug_screenshots/${profile.uid}_${Date.now()}.jpg`
        );
        await uploadBytes(storageRef, blob);
        screenshotUrl = await getDownloadURL(storageRef);
      }

      await addDoc(collection(db, 'bug_reports'), {
        uid: profile.uid,
        displayName: profile.displayName,
        email: profile.email,
        expiresAt: profile.expiresAt,
        description: bugDesc.trim(),
        screenshotUrl,
        platform: Platform.OS,
        createdAt: Date.now(),
        status: 'open',
      });

      setBugDesc('');
      setScreenshotUri(null);
      Alert.alert(
        'Bug Reported',
        'Thank you! Your report and profile have been sent to the Admin Panel.'
      );
    } catch (err: any) {
      Alert.alert('Submit Failed', err?.message || 'Could not submit bug report.');
    } finally {
      setSubmittingBug(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.drawer}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>SIDE SETTINGS</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={22} color="#fff" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
            {/* Profile & 1-Month Status */}
            <View style={styles.section}>
              <View style={styles.secRow}>
                <User size={16} color={COLORS.primary} />
                <Text style={styles.secTitle}>USER PROFILE</Text>
              </View>
              <Text style={styles.emailText}>{profile?.email}</Text>
              <View style={styles.trialPill}>
                <Text style={styles.trialText}>
                  Access Remaining: {daysRemaining} day(s)
                </Text>
              </View>

              <View style={styles.inlineRow}>
                <TextInput
                  style={styles.input}
                  placeholder="Custom Name"
                  placeholderTextColor={COLORS.textDim}
                  value={nameInput}
                  onChangeText={setNameInput}
                />
                <TouchableOpacity style={styles.smallBtn} onPress={handleSaveName}>
                  <Check size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Developer Info */}
            <View style={styles.section}>
              <Text style={styles.secTitle}>DEVELOPER INFO</Text>
              <Text style={styles.devName}>Made by {DEVELOPER_NAME}</Text>
              <TouchableOpacity
                style={styles.igBtn}
                onPress={() => Linking.openURL(DEVELOPER_INSTAGRAM)}
              >
                <Instagram size={18} color="#fff" />
                <Text style={styles.igText}>Follow on Instagram</Text>
              </TouchableOpacity>
            </View>

            {/* Submit Bug with Screenshot */}
            <View style={styles.section}>
              <View style={styles.secRow}>
                <Bug size={16} color={COLORS.warning} />
                <Text style={styles.secTitle}>SUBMIT BUG (WITH SCREENSHOT)</Text>
              </View>
              <TextInput
                style={[styles.input, { height: 80, textAlignVertical: 'top', marginTop: 8 }]}
                multiline
                placeholder="Describe the bug..."
                placeholderTextColor={COLORS.textDim}
                value={bugDesc}
                onChangeText={setBugDesc}
              />

              <TouchableOpacity style={styles.ssBtn} onPress={pickScreenshot}>
                <Camera size={16} color={COLORS.accent} />
                <Text style={styles.ssBtnText}>
                  {screenshotUri ? 'Change Screenshot' : 'Attach Screenshot'}
                </Text>
              </TouchableOpacity>

              {screenshotUri && (
                <Image source={{ uri: screenshotUri }} style={styles.previewImg} />
              )}

              <TouchableOpacity
                style={styles.submitBugBtn}
                onPress={handleSubmitBug}
                disabled={submittingBug}
              >
                {submittingBug ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitBugText}>Send Bug to Admin</Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Backend Server URL */}
            <View style={styles.section}>
              <View style={styles.secRow}>
                <Server size={16} color={COLORS.cyan} />
                <Text style={styles.secTitle}>YT PORTAL SERVER URL</Text>
              </View>
              <View style={[styles.inlineRow, { marginTop: 8 }]}>
                <TextInput
                  style={styles.input}
                  value={serverInput}
                  onChangeText={setServerInput}
                  autoCapitalize="none"
                />
                <TouchableOpacity style={styles.smallBtn} onPress={handleSaveServer}>
                  <Check size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
              <LogOut size={18} color={COLORS.danger} />
              <Text style={styles.logoutText}>Sign Out</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  drawer: {
    width: '88%',
    backgroundColor: COLORS.surface,
    height: '100%',
    paddingTop: 48,
    paddingHorizontal: 18,
    borderLeftWidth: 1,
    borderLeftColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  headerTitle: { color: '#fff', fontSize: 16, fontWeight: '900', letterSpacing: 1.5 },
  closeBtn: { padding: 6 },
  section: {
    backgroundColor: COLORS.bg,
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  secRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  secTitle: { color: COLORS.accent, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  emailText: { color: COLORS.textMuted, fontSize: 12, marginTop: 6 },
  trialPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(168, 85, 247, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginTop: 8,
    marginBottom: 10,
  },
  trialText: { color: COLORS.accent, fontSize: 12, fontWeight: '700' },
  inlineRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#fff',
    fontSize: 13,
  },
  smallBtn: {
    backgroundColor: COLORS.primaryDark,
    padding: 10,
    borderRadius: 10,
  },
  devName: { color: '#fff', fontSize: 14, fontWeight: '700', marginTop: 6, marginBottom: 10 },
  igBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#C13584',
    paddingVertical: 11,
    borderRadius: 12,
    gap: 8,
  },
  igText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  ssBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingVertical: 8,
  },
  ssBtnText: { color: COLORS.accent, fontSize: 13, fontWeight: '700' },
  previewImg: {
    width: '100%',
    height: 120,
    borderRadius: 10,
    marginTop: 8,
    resizeMode: 'cover',
  },
  submitBugBtn: {
    backgroundColor: COLORS.primaryDark,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  submitBugText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  logoutText: { color: COLORS.danger, fontWeight: '800', fontSize: 14 },
});
