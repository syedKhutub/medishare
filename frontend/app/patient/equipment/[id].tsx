import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '@/src/theme';
import { apiFetch } from '@/src/api';
import { StatusPill } from '@/src/ui/StatusPill';
import { Button } from '@/src/ui/Button';
import { useCart } from '@/src/useCart';
import { useToast } from '@/src/ui/ToastProvider';

export default function EquipmentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<any | null>(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const { add } = useCart();
  const { show } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<any>(`/equipment/${id}`);
      setItem(data);
    } catch (e: any) { show(e.message, 'error'); }
    finally { setLoading(false); }
  }, [id, show]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const doAdd = async () => {
    if (!item) return;
    await add({
      equipment_id: item.id,
      name: item.name,
      category: item.category,
      image_base64: item.image_base64 || '',
      quantity: qty,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    show('Added to cart', 'success');
    router.back();
  };

  const available = item?.quantity > 0;

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable testID="back-btn" onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="chevron-back" size={26} color={theme.color.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>{item?.name || 'Equipment'}</Text>
        <View style={{ width: 26 }} />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={styles.imgBox}>
          {item?.image_base64 ? (
            <Image source={{ uri: item.image_base64 }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          ) : (
            <Ionicons name="medkit-outline" size={64} color={theme.color.muted} />
          )}
        </View>
        <View style={styles.body}>
          {item && (
            <>
              <View style={styles.rowBetween}>
                <Text style={styles.name}>{item.name}</Text>
                <StatusPill kind={available ? 'success' : 'error'} label={available ? `In stock · ${item.quantity}` : 'Out of stock'} />
              </View>
              <Text style={styles.cat}>{item.category}</Text>
              <Text style={styles.desc}>{item.description || 'No description provided.'}</Text>

              {available && (
                <View style={styles.qtySection}>
                  <Text style={styles.qtyLabel}>Quantity</Text>
                  <View style={styles.qtyRow}>
                    <Pressable testID="qty-decr" style={styles.qtyBtn} onPress={() => setQty(Math.max(1, qty - 1))}>
                      <Ionicons name="remove" size={20} color={theme.color.onSurface} />
                    </Pressable>
                    <Text style={styles.qtyTxt}>{qty}</Text>
                    <Pressable testID="qty-incr" style={styles.qtyBtn} onPress={() => setQty(Math.min(item.quantity, qty + 1))}>
                      <Ionicons name="add" size={20} color={theme.color.onSurface} />
                    </Pressable>
                  </View>
                </View>
              )}
            </>
          )}
          {loading && <Text style={styles.desc}>Loading…</Text>}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button
          testID="add-to-cart-btn"
          title={available ? `Add ${qty} to Cart · Free` : 'Unavailable'}
          onPress={doAdd}
          disabled={!available}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  header: {
    height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: theme.color.divider,
  },
  headerTitle: { fontSize: 16, color: theme.color.onSurface, fontWeight: '500' as any, flex: 1, textAlign: 'center' },
  imgBox: { height: 280, backgroundColor: theme.color.surfaceSecondary, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 20, gap: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 22, color: theme.color.onSurface, flex: 1, paddingRight: 12 },
  cat: { fontSize: 13, color: theme.color.brandPrimary },
  desc: { fontSize: 14, color: theme.color.onSurfaceSecondary, lineHeight: 21, marginTop: 4 },
  qtySection: { marginTop: 8, gap: 8 },
  qtyLabel: { fontSize: 13, color: theme.color.onSurfaceSecondary },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  qtyBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: theme.color.surfaceSecondary, alignItems: 'center', justifyContent: 'center' },
  qtyTxt: { fontSize: 18, color: theme.color.onSurface, minWidth: 28, textAlign: 'center' },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    padding: 16, backgroundColor: theme.color.surface, borderTopWidth: 1, borderTopColor: theme.color.divider,
  },
});
