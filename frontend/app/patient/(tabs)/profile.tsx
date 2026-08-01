import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/src/theme';
import { secureGet, secureDelete, KEYS } from '@/src/storage';
import { useToast } from '@/src/ui/ToastProvider';

export default function ProfileScreen() {
  const router = useRouter();
  const { confirm, show } = useToast();
  const [me, setMe] = useState<any | null>(null);

  const load = useCallback(async () => {
    const raw = await secureGet(KEYS.PATIENT_INFO);
    setMe(raw ? JSON.parse(raw) : null);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const doLogout = () => {
    confirm({
      title: 'Log out?',
      message: 'You can log back in anytime with your mobile number.',
      confirmText: 'Log out',
      destructive: true,
      onConfirm: async () => {
        await secureDelete(KEYS.PATIENT_TOKEN);
        await secureDelete(KEYS.PATIENT_INFO);
        show('Logged out', 'info');
        router.replace('/');
      },
    });
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>Profile</Text>
        {me ? (
          <>
            <View style={styles.card}>
              <View style={styles.avatar}><Ionicons name="person" size={26} color={theme.color.brandPrimary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{me.name}</Text>
                <Text style={styles.sub}>{me.mobile}</Text>
              </View>
            </View>
            <View style={styles.box}>
              <View style={styles.rowLine}>
                <Ionicons name="location-outline" size={18} color={theme.color.brandPrimary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>Delivery Address</Text>
                  <Text style={styles.val}>{me.address}</Text>
                </View>
              </View>
            </View>
            <Pressable testID="logout-btn" onPress={doLogout} style={styles.logout}>
              <Ionicons name="log-out-outline" size={20} color={theme.color.error} />
              <Text style={styles.logoutTxt}>Log out</Text>
            </Pressable>
          </>
        ) : (
          <View style={styles.empty}>
            <Ionicons name="log-in-outline" size={48} color={theme.color.muted} />
            <Text style={styles.name}>Not logged in</Text>
            <Pressable testID="login-btn" style={styles.loginBtn} onPress={() => router.push('/patient/auth')}>
              <Text style={styles.loginTxt}>Login / Register</Text>
            </Pressable>
          </View>
        )}
        <View style={{ height: 24 }} />
        <Text style={styles.footerText}>CareShare · Powered by NGO partners</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  body: { padding: 20, gap: 16 },
  title: { fontSize: 22, color: theme.color.onSurface, marginBottom: 4 },
  card: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 16, borderRadius: 16, backgroundColor: theme.color.surfaceSecondary },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: theme.color.brandTertiary, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 17, color: theme.color.onSurface, fontWeight: '500' as any },
  sub: { fontSize: 13, color: theme.color.onSurfaceSecondary, marginTop: 2 },
  box: { borderRadius: 16, borderWidth: 1, borderColor: theme.color.border, padding: 16 },
  rowLine: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  lbl: { fontSize: 12, color: theme.color.onSurfaceSecondary, marginBottom: 2 },
  val: { fontSize: 14, color: theme.color.onSurface, lineHeight: 20 },
  logout: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: 14, borderWidth: 1, borderColor: theme.color.error, borderRadius: 12, justifyContent: 'center' },
  logoutTxt: { color: theme.color.error, fontSize: 15 },
  empty: { alignItems: 'center', gap: 12, padding: 32 },
  loginBtn: { backgroundColor: theme.color.brandPrimary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  loginTxt: { color: '#fff', fontSize: 14 },
  footerText: { fontSize: 12, color: theme.color.muted, textAlign: 'center' },
});
