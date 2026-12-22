import React from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Instagram, LockKeyhole, LogOut } from 'lucide-react-native';
import { COLORS, DEVELOPER_INSTAGRAM, DEVELOPER_NAME } from '../config/constants';
import { useAuth } from '../context/AuthContext';

export const ExpiredLockScreen: React.FC = () => {
  const { profile, logout } = useAuth();

  return (
    <LinearGradient colors={['#05050A', '#1A071E', '#05050A']} style={styles.container}>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <LockKeyhole size={36} color={COLORS.primary} />
        </View>

        <Text style={styles.title}>1-Month Access Ended</Text>
        <Text style={styles.desc}>
          Your 1-Month STORM MUSIC access has expired. Offline downloads, streaming, and
          advance batch tools are paused. Contact {DEVELOPER_NAME} to extend your time.
        </Text>

        <View style={styles.infoBox}>
          <Text style={styles.infoLabel}>Profile Name</Text>
          <Text style={styles.infoVal}>{profile?.displayName || 'Listener'}</Text>
          <Text style={[styles.infoLabel, { marginTop: 8 }]}>User ID (Share with Admin)</Text>
          <Text style={styles.uidVal} selectable>
            {profile?.uid}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.contactBtnWrap}
          onPress={() => Linking.openURL(DEVELOPER_INSTAGRAM)}
        >
          <LinearGradient
            colors={['#E1306C', COLORS.primaryDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.contactBtn}
          >
            <Instagram size={20} color="#fff" />
            <Text style={styles.contactText}>Contact {DEVELOPER_NAME} on Instagram</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <LogOut size={16} color={COLORS.textMuted} />
          <Text style={styles.logoutText}>Switch Account</Text>
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconCircle: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: 'rgba(168, 85, 247, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  title: { color: '#fff', fontSize: 22, fontWeight: '800', marginBottom: 10 },
  desc: {
    color: COLORS.textMuted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 18,
  },
  infoBox: {
    width: '100%',
    backgroundColor: COLORS.bg,
    borderRadius: 14,
    padding: 14,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  infoLabel: { color: COLORS.textDim, fontSize: 11, textTransform: 'uppercase' },
  infoVal: { color: '#fff', fontSize: 15, fontWeight: '700', marginTop: 2 },
  uidVal: { color: COLORS.accent, fontSize: 12, fontFamily: 'monospace', marginTop: 2 },
  contactBtnWrap: { width: '100%', borderRadius: 14, overflow: 'hidden' },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    gap: 8,
  },
  contactText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 18,
    padding: 8,
  },
  logoutText: { color: COLORS.textMuted, fontSize: 13 },
});
