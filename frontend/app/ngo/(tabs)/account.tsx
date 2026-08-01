import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/src/theme';
import { apiFetch } from '@/src/api';
import { secureDelete, KEYS } from '@/src/storage';
import { useToast } from '@/src/ui/ToastProvider';

export default function NgoAccount() {
  const router = useRouter();
  const { confirm, show } = useToast();
  const [me, setMe] = useState<any | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<any>('/auth/admin/me', { auth: 'admin' });
      setMe(data);
    } catch { router.replace('/ngo/login'); }
  }, [router]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const doLogout = () => {
    confirm({
      title: 'Log out?',
      confirmText: 'Log out',
      destructive: true,
      onConfirm: async () => {
        await secureDelete(KEYS.ADMIN_TOKEN);
        show('Logged out', 'info');
        router.replace('/');
      },
    });
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>Account</Text>
        <View style={styles.card}>
          <View style={styles.avatar}><Ionicons name="shield-checkmark" size={26} color={theme.color.brandPrimary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{me?.name || 'NGO Admin'}</Text>
            <Text style={styles.sub}>{me?.email || ''}</Text>
          </View>
        </View>
        <View style={styles.info}>
          <Ionicons name="information-circle-outline" size={18} color={theme.color.brandPrimary} />
          <Text style={styles.infoTxt}>Accepting a request auto-decrements stock. Denying restores it.</Text>
        </View>
        <Pressable testID="logout-btn" onPress={doLogout} style={styles.logout}>
          <Ionicons name="log-out-outline" size={20} color={theme.color.error} />
          <Text style={styles.logoutTxt}>Log out</Text>
        </Pressable>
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
  info: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: 12, backgroundColor: theme.color.brandTertiary, alignItems: 'flex-start' },
  infoTxt: { flex: 1, fontSize: 12, color: theme.color.onBrandTertiary, lineHeight: 18 },
  logout: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: 14, borderWidth: 1, borderColor: theme.color.error, borderRadius: 12, justifyContent: 'center' },
  logoutTxt: { color: theme.color.error, fontSize: 15 },
});
