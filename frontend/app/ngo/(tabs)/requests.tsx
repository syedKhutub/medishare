import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/src/theme';
import { apiFetch } from '@/src/api';
import { StatusPill } from '@/src/ui/StatusPill';
import { useToast } from '@/src/ui/ToastProvider';

type Req = {
  id: string; patient_name: string; patient_mobile: string; patient_address: string;
  items: any[]; status: string; notes: string; created_at: string;
};

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'denied', label: 'Denied' },
];

const statusKind = (s: string) => s === 'accepted' ? 'success' : s === 'denied' ? 'error' : 'warning';
const statusLabel = (s: string) => s === 'accepted' ? 'Accepted' : s === 'denied' ? 'Denied' : 'Pending';

export default function NgoRequests() {
  const [items, setItems] = useState<Req[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const { show, confirm } = useToast();

  const load = useCallback(async () => {
    try {
      const q = filter === 'all' ? '' : `?status=${filter}`;
      const data = await apiFetch<Req[]>(`/requests${q}`, { auth: 'admin' });
      setItems(data);
    } catch { setItems([]); }
    finally { setRefreshing(false); }
  }, [filter]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const setStatus = (id: string, status: 'accepted' | 'denied' | 'pending', name: string) => {
    const verb = status === 'accepted' ? 'Accept' : status === 'denied' ? 'Deny' : 'Keep pending';
    confirm({
      title: `${verb} request?`,
      message: status === 'accepted'
        ? `The requested items will be reserved for ${name}. Stock will be decremented.`
        : status === 'denied'
        ? `The request from ${name} will be denied. Stock will be restored if previously accepted.`
        : `The request will be moved back to pending.`,
      confirmText: verb,
      destructive: status === 'denied',
      onConfirm: async () => {
        try {
          await apiFetch(`/requests/${id}/status`, { method: 'PATCH', auth: 'admin', body: { status } });
          show(`Request ${status}`, 'success');
          load();
        } catch (e: any) { show(e.message || 'Failed', 'error'); }
      },
    });
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Patient Requests</Text>
        <Text style={styles.sub}>Review and take action on new requests</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {FILTERS.map((f) => {
            const active = f.key === filter;
            return (
              <Pressable
                key={f.key}
                testID={`filter-${f.key}`}
                onPress={() => setFilter(f.key)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipTxt, active && styles.chipTxtActive]}>{f.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <FlatList
        data={items}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="document-text-outline" size={48} color={theme.color.muted} />
            <Text style={styles.emptyText}>No requests</Text>
            <Text style={styles.emptySub}>Requests raised by patients will appear here.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const isOpen = !!expanded[item.id];
          return (
            <View style={styles.card} testID={`ngo-req-${item.id}`}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={styles.name}>{item.patient_name}</Text>
                  <Text style={styles.mobile}>{item.patient_mobile}</Text>
                </View>
                <StatusPill kind={statusKind(item.status)} label={statusLabel(item.status)} />
              </View>
              <Text style={styles.when}>{new Date(item.created_at).toLocaleString()}</Text>
              <Pressable onPress={() => setExpanded({ ...expanded, [item.id]: !isOpen })} style={styles.detailsToggle}>
                <Text style={styles.detailsTxt}>{isOpen ? 'Hide details' : 'View details'}</Text>
                <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={16} color={theme.color.brandPrimary} />
              </Pressable>
              {isOpen && (
                <View style={styles.detailsBox}>
                  <Text style={styles.detailLabel}>Address</Text>
                  <Text style={styles.detailVal}>{item.patient_address}</Text>
                  <Text style={styles.detailLabel}>Items ({item.items.length})</Text>
                  {item.items.map((it, idx) => (
                    <Text key={idx} style={styles.itemLine}>• {it.quantity} × {it.name}</Text>
                  ))}
                  {item.notes ? (
                    <>
                      <Text style={styles.detailLabel}>Notes</Text>
                      <Text style={styles.detailVal}>{item.notes}</Text>
                    </>
                  ) : null}
                </View>
              )}
              {item.status !== 'accepted' && item.status !== 'denied' && (
                <View style={styles.actions}>
                  <Pressable
                    testID={`deny-${item.id}`}
                    onPress={() => setStatus(item.id, 'denied', item.patient_name)}
                    style={[styles.actBtn, { borderColor: theme.color.error }]}
                  >
                    <Ionicons name="close" size={16} color={theme.color.error} />
                    <Text style={[styles.actTxt, { color: theme.color.error }]}>Deny</Text>
                  </Pressable>
                  <Pressable
                    testID={`accept-${item.id}`}
                    onPress={() => setStatus(item.id, 'accepted', item.patient_name)}
                    style={[styles.actBtn, { backgroundColor: theme.color.success, borderColor: theme.color.success }]}
                  >
                    <Ionicons name="checkmark" size={16} color="#fff" />
                    <Text style={[styles.actTxt, { color: '#fff' }]}>Accept</Text>
                  </Pressable>
                </View>
              )}
              {(item.status === 'accepted' || item.status === 'denied') && (
                <View style={styles.actions}>
                  <Pressable
                    testID={`reset-${item.id}`}
                    onPress={() => setStatus(item.id, 'pending', item.patient_name)}
                    style={[styles.actBtn, { borderColor: theme.color.warning }]}
                  >
                    <Ionicons name="refresh" size={16} color={theme.color.warning} />
                    <Text style={[styles.actTxt, { color: theme.color.warning }]}>Move to pending</Text>
                  </Pressable>
                </View>
              )}
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  header: { paddingHorizontal: 20, paddingTop: 8 },
  title: { fontSize: 22, color: theme.color.onSurface },
  sub: { fontSize: 13, color: theme.color.onSurfaceSecondary, marginTop: 2 },
  chipsRow: { paddingVertical: 12, gap: 8, paddingHorizontal: 2 },
  chip: { height: 36, paddingHorizontal: 14, borderRadius: 999, backgroundColor: theme.color.surfaceSecondary, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  chipActive: { backgroundColor: theme.color.brandPrimary },
  chipTxt: { fontSize: 13, color: theme.color.onSurfaceSecondary },
  chipTxtActive: { color: '#fff', fontWeight: '500' as any },
  card: { padding: 14, borderRadius: 16, borderWidth: 1, borderColor: theme.color.border, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  name: { fontSize: 15, color: theme.color.onSurface, fontWeight: '500' as any },
  mobile: { fontSize: 12, color: theme.color.onSurfaceSecondary, marginTop: 2 },
  when: { fontSize: 11, color: theme.color.muted },
  detailsToggle: { flexDirection: 'row', gap: 4, alignItems: 'center', alignSelf: 'flex-start', paddingVertical: 4 },
  detailsTxt: { color: theme.color.brandPrimary, fontSize: 13 },
  detailsBox: { padding: 12, borderRadius: 12, backgroundColor: theme.color.surfaceSecondary, gap: 4 },
  detailLabel: { fontSize: 11, color: theme.color.muted, textTransform: 'uppercase', letterSpacing: 0.4, marginTop: 4 },
  detailVal: { fontSize: 13, color: theme.color.onSurface },
  itemLine: { fontSize: 13, color: theme.color.onSurface, paddingLeft: 4 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  actBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, paddingVertical: 10, borderRadius: 10 },
  actTxt: { fontSize: 14, fontWeight: '500' as any },
  empty: { alignItems: 'center', padding: 40, gap: 6 },
  emptyText: { fontSize: 16, color: theme.color.onSurface, marginTop: 8 },
  emptySub: { fontSize: 13, color: theme.color.onSurfaceSecondary, textAlign: 'center' },
});
