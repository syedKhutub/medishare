import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl, TextInput, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/src/theme';
import { apiFetch } from '@/src/api';
import { StatusPill } from '@/src/ui/StatusPill';

type Equipment = {
  id: string; name: string; category: string; description: string; quantity: number; image_base64: string;
};

const CATEGORIES = ['All', 'Beds', 'Oxygen', 'Mobility', 'Monitoring', 'Other'];

export default function Discover() {
  const router = useRouter();
  const [items, setItems] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<Equipment[]>('/equipment');
      setItems(data);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = items.filter((it) => {
    if (category !== 'All' && it.category.toLowerCase() !== category.toLowerCase()) return false;
    if (query && !it.name.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.hi}>Available Equipment</Text>
        <Text style={styles.sub}>Free to request from partner NGOs</Text>
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={theme.color.muted} />
          <TextInput
            testID="search-input"
            placeholder="Search bed, oxygen..."
            value={query}
            onChangeText={setQuery}
            style={styles.searchInput}
            placeholderTextColor={theme.color.muted}
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {CATEGORIES.map((c) => {
            const active = c === category;
            return (
              <Pressable
                key={c}
                testID={`cat-${c.toLowerCase()}`}
                onPress={() => setCategory(c)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipTxt, active && styles.chipTxtActive]}>{c}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(it) => it.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Ionicons name="cube-outline" size={48} color={theme.color.muted} />
              <Text style={styles.emptyText}>No equipment available yet</Text>
              <Text style={styles.emptySub}>Check back soon or contact the NGO for updates.</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const available = item.quantity > 0;
          return (
            <Pressable
              testID={`equipment-${item.id}`}
              disabled={!available}
              onPress={() => router.push(`/patient/equipment/${item.id}`)}
              style={[styles.card, !available && styles.cardDim]}
            >
              <View style={styles.imgBox}>
                {item.image_base64 ? (
                  <Image source={{ uri: item.image_base64 }} style={styles.img} contentFit="cover" />
                ) : (
                  <Ionicons name="medkit-outline" size={36} color={theme.color.muted} />
                )}
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.cat} numberOfLines={1}>{item.category}</Text>
                <View style={styles.rowBetween}>
                  <StatusPill
                    kind={available ? 'success' : 'error'}
                    label={available ? `In stock · ${item.quantity}` : 'Out of stock'}
                    testID={`status-${item.id}`}
                  />
                  {available && <Ionicons name="chevron-forward" size={20} color={theme.color.muted} />}
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 },
  hi: { fontSize: 22, color: theme.color.onSurface, marginBottom: 2 },
  sub: { fontSize: 13, color: theme.color.onSurfaceSecondary, marginBottom: 14 },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: theme.color.surfaceSecondary, borderRadius: 12, paddingHorizontal: 12, height: 44,
  },
  searchInput: { flex: 1, fontSize: 14, color: theme.color.onSurface },
  chipsRow: { paddingVertical: 12, gap: 8, paddingHorizontal: 2 },
  chip: {
    height: 36, paddingHorizontal: 14, borderRadius: 999, backgroundColor: theme.color.surfaceSecondary,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  chipActive: { backgroundColor: theme.color.brandPrimary },
  chipTxt: { fontSize: 13, color: theme.color.onSurfaceSecondary },
  chipTxtActive: { color: '#fff', fontWeight: '500' as any },
  card: {
    flexDirection: 'row', gap: 12, padding: 12, backgroundColor: theme.color.surface,
    borderRadius: 16, borderWidth: 1, borderColor: theme.color.border, alignItems: 'center',
  },
  cardDim: { opacity: 0.55 },
  imgBox: {
    width: 84, height: 84, borderRadius: 12, backgroundColor: theme.color.surfaceSecondary,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  img: { width: '100%', height: '100%' },
  name: { fontSize: 15, color: theme.color.onSurface, fontWeight: '500' as any },
  cat: { fontSize: 12, color: theme.color.onSurfaceSecondary },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  empty: { alignItems: 'center', padding: 40, gap: 8 },
  emptyText: { fontSize: 15, color: theme.color.onSurface, marginTop: 8 },
  emptySub: { fontSize: 13, color: theme.color.onSurfaceSecondary, textAlign: 'center' },
});
