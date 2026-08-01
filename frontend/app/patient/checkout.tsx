import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/src/theme';
import { useCart } from '@/src/useCart';
import { Field } from '@/src/ui/Field';
import { Button } from '@/src/ui/Button';
import { apiFetch } from '@/src/api';
import { secureGet, KEYS } from '@/src/storage';
import { useToast } from '@/src/ui/ToastProvider';

export default function Checkout() {
  const router = useRouter();
  const { cart, clear } = useCart();
  const { show, confirm } = useToast();
  const [me, setMe] = useState<any | null>(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const raw = await secureGet(KEYS.PATIENT_INFO);
      setMe(raw ? JSON.parse(raw) : null);
    })();
  }, []);

  const submit = () => {
    confirm({
      title: 'Submit request?',
      message: `You'll request ${cart.length} item(s). The NGO will review and confirm logistics.`,
      confirmText: 'Submit',
      onConfirm: async () => {
        setLoading(true);
        try {
          await apiFetch('/requests', {
            method: 'POST', auth: 'patient',
            body: { items: cart.map((c) => ({ equipment_id: c.equipment_id, quantity: c.quantity })), notes },
          });
          await clear();
          show('Request submitted', 'success');
          router.replace('/patient/requests');
        } catch (e: any) {
          show(e.message || 'Failed to submit', 'error');
        } finally { setLoading(false); }
      },
    });
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable testID="back-btn" onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="chevron-back" size={26} color={theme.color.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 26 }} />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {me && (
            <View style={styles.card}>
              <Text style={styles.section}>Delivery to</Text>
              <Text style={styles.name}>{me.name}</Text>
              <Text style={styles.sub}>{me.mobile}</Text>
              <Text style={styles.addr}>{me.address}</Text>
            </View>
          )}

          <View style={styles.card}>
            <Text style={styles.section}>Items ({cart.length})</Text>
            {cart.map((c) => (
              <View key={c.equipment_id} style={styles.line}>
                <Text style={styles.lineTxt}>{c.quantity} × {c.name}</Text>
                <Text style={styles.freeTxt}>Free</Text>
              </View>
            ))}
            <View style={styles.divider} />
            <View style={styles.totalRow}>
              <Text style={styles.totalLbl}>Total fees</Text>
              <Text style={styles.totalVal}>₹0.00</Text>
            </View>
            <Text style={styles.zeroHint}>Provided free of cost by the NGO.</Text>
          </View>

          <Field
            testID="notes-input"
            label="Notes for NGO (optional)"
            placeholder="Any specific instructions"
            value={notes}
            onChangeText={setNotes}
            multiline
            style={{ minHeight: 88, textAlignVertical: 'top' as any, paddingTop: 12 }}
          />
        </ScrollView>
        <View style={styles.footer}>
          <Button testID="submit-request-btn" title="Submit Request" onPress={submit} loading={loading} disabled={cart.length === 0} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  header: {
    height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: theme.color.divider,
  },
  headerTitle: { fontSize: 16, color: theme.color.onSurface, fontWeight: '500' as any },
  body: { padding: 20, gap: 16 },
  card: { padding: 16, borderRadius: 16, borderWidth: 1, borderColor: theme.color.border, gap: 4 },
  section: { fontSize: 12, color: theme.color.onSurfaceSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  name: { fontSize: 16, color: theme.color.onSurface, fontWeight: '500' as any },
  sub: { fontSize: 13, color: theme.color.onSurfaceSecondary, marginTop: 2 },
  addr: { fontSize: 14, color: theme.color.onSurface, marginTop: 6, lineHeight: 20 },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  lineTxt: { fontSize: 14, color: theme.color.onSurface, flex: 1, paddingRight: 12 },
  freeTxt: { fontSize: 13, color: theme.color.success },
  divider: { height: 1, backgroundColor: theme.color.divider, marginVertical: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLbl: { fontSize: 14, color: theme.color.onSurfaceSecondary },
  totalVal: { fontSize: 20, color: theme.color.success, fontWeight: '500' as any },
  zeroHint: { fontSize: 12, color: theme.color.onSurfaceSecondary, marginTop: 6 },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: theme.color.divider, backgroundColor: theme.color.surface },
});
