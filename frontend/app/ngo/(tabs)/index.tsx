import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/src/theme';
import { apiFetch } from '@/src/api';
import { secureGet, KEYS } from '@/src/storage';

export default function Dashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const t = await secureGet(KEYS.ADMIN_TOKEN);
    if (!t) { router.replace('/ngo/login'); return; }
    try {
      const s = await apiFetch<any>('/admin/stats', { auth: 'admin' });
      setStats(s);
    } catch (e: any) {
      if (String(e.message).includes('401')) router.replace('/ngo/login');
    } finally { setRefreshing(false); }
  }, [router]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        <Text style={styles.hi}>Hi, NGO Admin</Text>
        <Text style={styles.sub}>Here{"'"}s an overview of your inventory & requests</Text>

        <View style={styles.grid}>
          <View style={[styles.kpi, { backgroundColor: theme.color.brandTertiary }]}>
            <Ionicons name="cube" size={20} color={theme.color.brandPrimary} />
            <Text style={styles.kpiValue}>{stats?.total_items ?? '–'}</Text>
            <Text style={styles.kpiLabel}>Total items</Text>
          </View>
          <View style={[styles.kpi, { backgroundColor: '#E6F8ED' }]}>
            <Ionicons name="checkmark-done" size={20} color={theme.color.success} />
            <Text style={[styles.kpiValue, { color: theme.color.success }]}>{stats?.in_stock_items ?? '–'}</Text>
            <Text style={styles.kpiLabel}>In stock</Text>
          </View>
          <View style={[styles.kpi, { backgroundColor: '#FFF3E0' }]}>
            <Ionicons name="time" size={20} color={theme.color.warning} />
            <Text style={[styles.kpiValue, { color: theme.color.warning }]}>{stats?.pending_requests ?? '–'}</Text>
            <Text style={styles.kpiLabel}>Pending</Text>
          </View>
          <View style={[styles.kpi, { backgroundColor: '#E5F0FA' }]}>
            <Ionicons name="paper-plane" size={20} color={theme.color.brandPrimary} />
            <Text style={[styles.kpiValue, { color: theme.color.brandPrimary }]}>{stats?.accepted_requests ?? '–'}</Text>
            <Text style={styles.kpiLabel}>Accepted</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Quick actions</Text>
        <Pressable
          testID="quick-add-item"
          style={styles.action}
          onPress={() => router.push('/ngo/equipment/edit')}
        >
          <View style={[styles.actionIcon, { backgroundColor: theme.color.brandTertiary }]}>
            <Ionicons name="add" size={22} color={theme.color.brandPrimary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.actionTitle}>Add new equipment</Text>
            <Text style={styles.actionSub}>Register a new item into inventory</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={theme.color.muted} />
        </Pressable>
        <Pressable
          testID="quick-view-requests"
          style={styles.action}
          onPress={() => router.push('/ngo/requests')}
        >
          <View style={[styles.actionIcon, { backgroundColor: '#FFF3E0' }]}>
            <Ionicons name="reader" size={22} color={theme.color.warning} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.actionTitle}>Review pending requests</Text>
            <Text style={styles.actionSub}>Accept, deny, or keep pending</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={theme.color.muted} />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  body: { padding: 20, paddingBottom: 32, gap: 12 },
  hi: { fontSize: 24, color: theme.color.onSurface },
  sub: { fontSize: 13, color: theme.color.onSurfaceSecondary, marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
  kpi: { width: '47.5%', padding: 14, borderRadius: 16, gap: 4 },
  kpiValue: { fontSize: 26, color: theme.color.onSurface, fontWeight: '500' as any, marginTop: 6 },
  kpiLabel: { fontSize: 12, color: theme.color.onSurfaceSecondary },
  sectionTitle: { fontSize: 13, color: theme.color.muted, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 12 },
  action: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
    borderRadius: 16, borderWidth: 1, borderColor: theme.color.border,
  },
  actionIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actionTitle: { fontSize: 15, color: theme.color.onSurface, fontWeight: '500' as any },
  actionSub: { fontSize: 12, color: theme.color.onSurfaceSecondary, marginTop: 2 },
});
