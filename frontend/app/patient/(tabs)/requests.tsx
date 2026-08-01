import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/src/theme';
import { apiFetch } from '@/src/api';
import { StatusPill } from '@/src/ui/StatusPill';
import { secureGet, KEYS } from '@/src/storage';

type Req = {
  id: string; items: any[]; status: string; created_at: string; notes: string;
};

const statusKind = (s: string) => s === 'accepted' ? 'success' : s === 'denied' ? 'error' : 'warning';
const statusLabel = (s: string) => s === 'accepted' ? 'Accepted' : s === 'denied' ? 'Denied' : 'Pending';

export default function RequestsScreen() {
  const [reqs, setReqs] = useState<Req[]>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(false);
  const [loggedIn, setLoggedIn] = useState(true);
  const router = useRouter();

  const load = useCallback(async () => {
    const t = await secureGet(KEYS.PATIENT_TOKEN);
    if (!t) { setLoggedIn(false); setLoading(false); return; }
    setLoggedIn(true);
    try {
      const data = await apiFetch<Req[]>('/requests/mine', { auth: 'patient' });
      setReqs(data);
    } catch { setReqs([]); }
    finally { setLoading(false); setRefresh(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!loggedIn) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <View style={styles.empty}>
          <Ionicons name="log-in-outline" size={48} color={theme.color.muted} />
          <Text style={styles.emptyText}>Please login</Text>
          <Text style={styles.emptySub}>Login to view your requests.</Text>
          <Pressable testID="login-btn" style={styles.browseBtn} onPress={() => router.push('/patient/auth')}>
            <Text style={styles.browseTxt}>Login</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>My Requests</Text>
        <Text style={styles.sub}>Track the status of your equipment requests</Text>
      </View>
      <FlatList
        data={reqs}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}
        refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} />}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Ionicons name="document-text-outline" size={48} color={theme.color.muted} />
              <Text style={styles.emptyText}>No requests yet</Text>
              <Text style={styles.emptySub}>Requests you raise will appear here.</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <View style={styles.card} testID={`req-${item.id}`}>
            <View style={styles.rowBetween}>
              <Text style={styles.reqId}>Request #{item.id.slice(0, 8).toUpperCase()}</Text>
              <StatusPill kind={statusKind(item.status)} label={statusLabel(item.status)} testID={`req-status-${item.id}`} />
            </View>
            <Text style={styles.when}>{new Date(item.created_at).toLocaleString()}</Text>
            <View style={{ height: 8 }} />
            {item.items.map((it, idx) => (
              <View key={idx} style={styles.itemLine}>
                <Ionicons name="ellipse" size={6} color={theme.color.brandPrimary} />
                <Text style={styles.itemTxt} numberOfLines={1}>{it.quantity} × {it.name}</Text>
              </View>
            ))}
            {item.notes ? <Text style={styles.notes}>“{item.notes}”</Text> : null}
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  title: { fontSize: 22, color: theme.color.onSurface },
  sub: { fontSize: 13, color: theme.color.onSurfaceSecondary, marginTop: 2 },
  card: { padding: 14, borderRadius: 16, borderWidth: 1, borderColor: theme.color.border, gap: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reqId: { fontSize: 14, color: theme.color.onSurface, fontWeight: '500' as any },
  when: { fontSize: 12, color: theme.color.onSurfaceSecondary },
  itemLine: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 2 },
  itemTxt: { fontSize: 13, color: theme.color.onSurface, flex: 1 },
  notes: { fontSize: 13, color: theme.color.onSurfaceSecondary, fontStyle: 'italic', marginTop: 6 },
  empty: { alignItems: 'center', padding: 40, gap: 6 },
  emptyText: { fontSize: 16, color: theme.color.onSurface, marginTop: 8 },
  emptySub: { fontSize: 13, color: theme.color.onSurfaceSecondary, textAlign: 'center', marginBottom: 12 },
  browseBtn: { backgroundColor: theme.color.brandPrimary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginTop: 8 },
  browseTxt: { color: '#fff', fontSize: 14 },
});
