import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { theme } from '@/src/theme';
import { Field } from '@/src/ui/Field';
import { Button } from '@/src/ui/Button';
import { apiFetch } from '@/src/api';
import { useToast } from '@/src/ui/ToastProvider';

const CATEGORIES = ['Beds', 'Oxygen', 'Mobility', 'Monitoring', 'Other'];

export default function EquipmentEdit() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const { show, confirm } = useToast();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Beds');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [image, setImage] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingItem, setLoadingItem] = useState(isEdit);

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const item = await apiFetch<any>(`/equipment/${id}`, { auth: 'admin' });
        setName(item.name);
        setCategory(item.category);
        setDescription(item.description || '');
        setQuantity(String(item.quantity));
        setImage(item.image_base64 || '');
      } catch (e: any) { show(e.message, 'error'); }
      finally { setLoadingItem(false); }
    })();
  }, [id, isEdit, show]);

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      show('Permission required to select an image', 'error');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.6,
      base64: true,
    });
    if (!res.canceled && res.assets[0]?.base64) {
      const mime = res.assets[0].mimeType || 'image/jpeg';
      setImage(`data:${mime};base64,${res.assets[0].base64}`);
    }
  };

  const save = () => {
    if (!name.trim()) return show('Enter a name', 'error');
    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty < 0) return show('Quantity must be 0 or more', 'error');

    confirm({
      title: isEdit ? 'Save changes?' : 'Create item?',
      message: isEdit ? 'The equipment details will be updated.' : `"${name}" will be added to the inventory.`,
      confirmText: 'Save',
      onConfirm: async () => {
        setLoading(true);
        try {
          const body = { name: name.trim(), category, description: description.trim(), quantity: qty, image_base64: image };
          if (isEdit) {
            await apiFetch(`/equipment/${id}`, { method: 'PUT', auth: 'admin', body });
            show('Updated', 'success');
          } else {
            await apiFetch('/equipment', { method: 'POST', auth: 'admin', body });
            show('Created', 'success');
          }
          router.back();
        } catch (e: any) { show(e.message || 'Failed', 'error'); }
        finally { setLoading(false); }
      },
    });
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable testID="close-btn" onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="close" size={26} color={theme.color.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>{isEdit ? 'Edit item' : 'Add equipment'}</Text>
        <View style={{ width: 26 }} />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Pressable testID="pick-image-btn" onPress={pickImage} style={styles.imgPicker}>
            {image ? (
              <Image source={{ uri: image }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
            ) : (
              <View style={{ alignItems: 'center', gap: 6 }}>
                <Ionicons name="image-outline" size={32} color={theme.color.muted} />
                <Text style={styles.imgHint}>Tap to add photo</Text>
              </View>
            )}
          </Pressable>
          <Field testID="input-name" label="Name" placeholder="e.g. Oxygen Concentrator 5L" value={name} onChangeText={setName} />
          <Text style={styles.label}>Category</Text>
          <View style={styles.catRow}>
            {CATEGORIES.map((c) => {
              const active = c === category;
              return (
                <Pressable
                  key={c}
                  testID={`cat-opt-${c.toLowerCase()}`}
                  onPress={() => setCategory(c)}
                  style={[styles.catChip, active && styles.catChipActive]}
                >
                  <Text style={[styles.catTxt, active && styles.catTxtActive]}>{c}</Text>
                </Pressable>
              );
            })}
          </View>
          <Field
            testID="input-quantity"
            label="Quantity available"
            placeholder="0"
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="number-pad"
          />
          <Field
            testID="input-description"
            label="Description (optional)"
            placeholder="Model, condition, accessories..."
            value={description}
            onChangeText={setDescription}
            multiline
            style={{ minHeight: 88, textAlignVertical: 'top' as any, paddingTop: 12 }}
          />
          {loadingItem && <Text style={styles.hint}>Loading...</Text>}
        </ScrollView>
        <View style={styles.footer}>
          <Button testID="save-btn" title={isEdit ? 'Save changes' : 'Create item'} onPress={save} loading={loading} />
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
  body: { padding: 20, gap: 14 },
  imgPicker: {
    height: 180, borderRadius: 16, backgroundColor: theme.color.surfaceSecondary,
    borderWidth: 1, borderColor: theme.color.border, alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  imgHint: { fontSize: 13, color: theme.color.muted },
  label: { fontSize: 13, color: theme.color.onSurfaceSecondary, marginLeft: 2 },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: theme.color.surfaceSecondary },
  catChipActive: { backgroundColor: theme.color.brandPrimary },
  catTxt: { fontSize: 13, color: theme.color.onSurfaceSecondary },
  catTxtActive: { color: '#fff', fontWeight: '500' as any },
  hint: { fontSize: 12, color: theme.color.muted },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: theme.color.divider, backgroundColor: theme.color.surface },
});
