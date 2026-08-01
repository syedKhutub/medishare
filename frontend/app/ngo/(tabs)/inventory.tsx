import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/src/theme';
import { apiFetch } from '@/src/api';
import { StatusPill } from '@/src/ui/StatusPill';
import { useToast } from '@/src/ui/ToastProvider';

type Equipment = {
  id: string; name: string; category: string; description: string; quantity: number; image_base64: string;
};

export default function Inventory() {
  const router = useRouter();
  const { confirm, show } = useToast();
  const [items, setItems] = useState<Equipment[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<Equipment[]>('/equipment', { auth: 'admin' });
      setItems(data);
    } catch { setItems([]); }
    finally { setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const del = (it: Equipment) => {
    confirm({
      title: `Delete "${it.name}"?`,
      message: 'This will permanently remove the item from the inventory.',
      confirmText: 'Delete',
      destructive: true,
      onConfirm: async () => {
        try {
          await apiFetch(`/equipment/${it.id}`, { method: 'DELETE', auth: 'admin' });
          show('Deleted', 'success');
          load();
        } catch (e: any) { show(e.message, 'error'); }
      },
    });
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Inventory</Text>
          <Text style={styles.sub}>{items.length} items · Manage stock</Text>
        </View>
        <Pressable
          testID="add-item-btn"
          onPress={() => router.push('/ngo/equipment/edit')}
          style={styles.addBtn}
        >
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.addBtnTxt}>Add</Text>
        </Pressable>
      </View>

      <FlatList
        data={items}
        keyExtractor={(it) => it.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="cube-outline" size={48} color={theme.color.muted} />
            <Text style={styles.emptyText}>No items yet</Text>
            <Text style={styles.emptySub}>Tap {"\""}Add{"\""} to create your first equipment.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const inStock = item.quantity > 0;
          return (
            <View style={styles.card} testID={`inv-item-${item.id}`}>
              <View style={styles.imgBox}>
                {item.image_base64 ? (
                  <Image source={{ uri: item.image_base64 }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                ) : (
                  <Ionicons name="medkit-outline" size={28} color={theme.color.muted} />
                )}
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.cat}>{item.category}</Text>
                <StatusPill kind={inStock ? 'success' : 'error'} label={inStock ? `In stock · ${item.quantity}` : 'Out of stock'} />
              </View>
              <View style={styles.actions}>
                <Pressable
                  testID={`edit-${item.id}`}
                  style={styles.iconBtn}
                  onPress={() => router.push({ pathname: '/ngo/equipment/edit', params: { id: item.id } })}
                >
                  <Ionicons name="pencil" size={18} color={theme.color.brandPrimary} />
                </Pressable>
                <Pressable testID={`delete-${item.id}`} style={styles.iconBtn} onPress={() => del(item)}>
                  <Ionicons name="trash-outline" size={18} color={theme.color.error} />
                </Pressable>
              </View>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 12,
  },
  title: { fontSize: 22, color: theme.color.onSurface },
  sub: { fontSize: 13, color: theme.color.onSurfaceSecondary, marginTop: 2 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: theme.color.brandPrimary, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999 },
  addBtnTxt: { color: '#fff', fontSize: 14, fontWeight: '500' as any },
  card: {
    flexDirection: 'row', gap: 12, padding: 12, borderRadius: 16,
    borderWidth: 1, borderColor: theme.color.border, alignItems: 'center',
  },
  imgBox: { width: 68, height: 68, borderRadius: 12, backgroundColor: theme.color.surfaceSecondary, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { fontSize: 15, color: theme.color.onSurface, fontWeight: '500' as any },
  cat: { fontSize: 12, color: theme.color.onSurfaceSecondary },
  actions: { flexDirection: 'column', gap: 8 },
  iconBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: theme.color.surfaceSecondary, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', padding: 40, gap: 6 },
  emptyText: { fontSize: 16, color: theme.color.onSurface, marginTop: 8 },
  emptySub: { fontSize: 13, color: theme.color.onSurfaceSecondary, textAlign: 'center' },
});
