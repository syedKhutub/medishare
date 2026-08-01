import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/src/theme';
import { secureGet, KEYS } from '@/src/storage';

export default function Landing() {
  const router = useRouter();
  const [hasPatient, setHasPatient] = useState(false);
  const [hasAdmin, setHasAdmin] = useState(false);

  useEffect(() => {
    (async () => {
      setHasPatient(!!(await secureGet(KEYS.PATIENT_TOKEN)));
      setHasAdmin(!!(await secureGet(KEYS.ADMIN_TOKEN)));
    })();
  }, []);

  return (
    <View style={styles.root}>
      <View style={styles.hero}>
        <Image
          source="https://images.unsplash.com/photo-1710074213379-2a9c2653046a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2OTF8MHwxfHNlYXJjaHwyfHxtZWRpY2FsJTIwZXF1aXBtZW50JTIwcGF0aWVudCUyMGhvc3BpdGFsfGVufDB8fHx8MTc4NTU4MDUwMXww&ixlib=rb-4.1.0&q=85"
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        <LinearGradient
          colors={["rgba(0,91,150,0.15)", "rgba(0,91,150,0.85)"]}
          style={StyleSheet.absoluteFill}
        />
        <SafeAreaView edges={['top']} style={styles.heroInner}>
          <View style={styles.brandRow}>
            <View style={styles.logoDot}>
              <Ionicons name="medkit" size={20} color={theme.color.brandPrimary} />
            </View>
            <Text style={styles.brand}>CareShare</Text>
          </View>
          <Text style={styles.title}>Medical Equipment Access,{"\n"}When You Need It Most.</Text>
          <Text style={styles.subtitle}>An NGO-powered platform to share patient beds, oxygen concentrators, and life-saving equipment.</Text>
        </SafeAreaView>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Continue as</Text>

        <Pressable
          testID="continue-as-patient"
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
          onPress={() => router.push(hasPatient ? '/patient' : '/patient/auth')}
        >
          <View style={[styles.cardIcon, { backgroundColor: theme.color.brandTertiary }]}>
            <Ionicons name="person" size={22} color={theme.color.brandPrimary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>I need equipment</Text>
            <Text style={styles.cardSub}>Browse inventory & request items</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={theme.color.muted} />
        </Pressable>

        <Pressable
          testID="continue-as-guest"
          style={({ pressed }) => [styles.cardOutline, pressed && { opacity: 0.9 }]}
          onPress={() => router.push('/patient')}
        >
          <Ionicons name="eye-outline" size={20} color={theme.color.brandPrimary} />
          <Text style={styles.cardOutlineText}>Browse as guest</Text>
        </Pressable>

        <View style={styles.divider} />

        <Pressable
          testID="continue-as-ngo"
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
          onPress={() => router.push(hasAdmin ? '/ngo' : '/ngo/login')}
        >
          <View style={[styles.cardIcon, { backgroundColor: '#E5F0FA' }]}>
            <Ionicons name="shield-checkmark" size={22} color={theme.color.brand} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>NGO Admin</Text>
            <Text style={styles.cardSub}>Manage inventory & requests</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={theme.color.muted} />
        </Pressable>

        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  hero: { height: 320, overflow: 'hidden' },
  heroInner: { flex: 1, paddingHorizontal: 24, paddingBottom: 24, justifyContent: 'flex-end' },
  brandRow: { position: 'absolute', top: 16, left: 24, flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoDot: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  brand: { color: '#fff', fontSize: 18 },
  title: { color: '#fff', fontSize: 26, marginBottom: 8, lineHeight: 32 },
  subtitle: { color: 'rgba(255,255,255,0.9)', fontSize: 14, lineHeight: 20 },
  body: { padding: 24, gap: 12 },
  sectionTitle: { fontSize: 13, color: theme.color.muted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: theme.color.surfaceSecondary,
  },
  cardIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 16, color: theme.color.onSurface, marginBottom: 2 },
  cardSub: { fontSize: 13, color: theme.color.onSurfaceSecondary },
  cardOutline: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    padding: 14, borderRadius: 12, borderWidth: 1, borderColor: theme.color.brandPrimary,
  },
  cardOutlineText: { color: theme.color.brandPrimary, fontSize: 15 },
  divider: { height: 1, backgroundColor: theme.color.divider, marginVertical: 8 },
});
