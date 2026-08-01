import React from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/src/theme';
import { useCart } from '@/src/useCart';
import { Button } from '@/src/ui/Button';
import { secureGet, KEYS } from '@/src/storage';
import { useToast } from '@/src/ui/ToastProvider';

export default function CartScreen() {
  const { cart, remove, setQty, loaded } = useCart();
  const router = useRouter();
  const { show } = useToast();

  const goCheckout = async () => {
    if (!cart.length) return;
    const token = await secureGet(KEYS.PATIENT_TOKEN);
    if (!token) {
      show('Please login to continue', 'info');
      return router.push('/patient/auth');
    }
    router.push('/patient/checkout');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Cart</Text>
        <Text style={styles.sub}>{cart.length} item{cart.length !== 1 ? 's' : ''} · Free of cost</Text>
      </View>

      <FlatList
        data={cart}
        keyExtractor={(c) => c.equipment_id}
        contentContainerStyle={{ padding: 16, paddingBottom: 140, gap: 12 }}
        ListEmptyComponent={
          loaded ? (
            <View style={styles.empty}>
              <Ionicons name="cart-outline" size={48} color={theme.color.muted} />
              <Text style={styles.emptyText}>Your cart is empty</Text>
              <Text style={styles.emptySub}>Browse equipment and add what you need.</Text>
              <Pressable testID="browse-btn" onPress={() => router.push('/patient')} style={styles.browseBtn}>
                <Text style={styles.browseTxt}>Browse Equipment</Text>
              </Pressable>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <View style={styles.row} testID={`cart-line-${item.equipment_id}`}>
            <View style={styles.imgBox}>
              {item.image_base64 ? (
                <Image source={{ uri: item.image_base64 }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
              ) : (
                <Ionicons name="medkit-outline" size={28} color={theme.color.muted} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.cat}>{item.category}</Text>
              <View style={styles.qtyRow}>
                <Pressable testID={`decr-${item.equipment_id}`} onPress={() => setQty(item.equipment_id, item.quantity - 1)} style={styles.qtyBtn}>
                  <Ionicons name="remove" size={18} color={theme.color.onSurface} />
                </Pressable>
                <Text style={styles.qtyTxt}>{item.quantity}</Text>
                <Pressable testID={`incr-${item.equipment_id}`} onPress={() => setQty(item.equipment_id, item.quantity + 1)} style={styles.qtyBtn}>
                  <Ionicons name="add" size={18} color={theme.color.onSurface} />
                </Pressable>
              </View>
            </View>
            <Pressable testID={`del-${item.equipment_id}`} onPress={() => remove(item.equipment_id)} hitSlop={8}>
              <Ionicons name="trash-outline" size={20} color={theme.color.error} />
            </Pressable>
          </View>
        )}
      />

      {cart.length > 0 && (
        <View style={styles.footer}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLbl}>Total fees</Text>
            <Text style={styles.totalVal}>₹0.00</Text>
          </View>
          <Button testID="checkout-btn" title="Proceed to Checkout" onPress={goCheckout} />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  title: { fontSize: 22, color: theme.color.onSurface },
  sub: { fontSize: 13, color: theme.color.onSurfaceSecondary, marginTop: 2 },
  row: {
    flexDirection: 'row', gap: 12, padding: 12, backgroundColor: theme.color.surface,
    borderRadius: 16, borderWidth: 1, borderColor: theme.color.border, alignItems: 'center',
  },
  imgBox: { width: 68, height: 68, borderRadius: 12, backgroundColor: theme.color.surfaceSecondary, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { fontSize: 15, color: theme.color.onSurface, fontWeight: '500' as any },
  cat: { fontSize: 12, color: theme.color.onSurfaceSecondary, marginTop: 2 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  qtyBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: theme.color.surfaceSecondary, alignItems: 'center', justifyContent: 'center' },
  qtyTxt: { fontSize: 14, minWidth: 20, textAlign: 'center', color: theme.color.onSurface },
  footer: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    backgroundColor: theme.color.surface, padding: 16, paddingBottom: 24,
    borderTopWidth: 1, borderTopColor: theme.color.divider, gap: 10,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLbl: { fontSize: 14, color: theme.color.onSurfaceSecondary },
  totalVal: { fontSize: 20, color: theme.color.success, fontWeight: '500' as any },
  empty: { alignItems: 'center', padding: 40, gap: 6 },
  emptyText: { fontSize: 16, color: theme.color.onSurface, marginTop: 8 },
  emptySub: { fontSize: 13, color: theme.color.onSurfaceSecondary, textAlign: 'center', marginBottom: 12 },
  browseBtn: { backgroundColor: theme.color.brandPrimary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  browseTxt: { color: '#fff', fontSize: 14 },
});
