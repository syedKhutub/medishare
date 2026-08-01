import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/src/theme';
import { Field } from '@/src/ui/Field';
import { Button } from '@/src/ui/Button';
import { apiFetch } from '@/src/api';
import { secureSet, KEYS } from '@/src/storage';
import { useToast } from '@/src/ui/ToastProvider';

export default function NgoLogin() {
  const router = useRouter();
  const { show } = useToast();
  const [email, setEmail] = useState('admin@ngo.org');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const login = async () => {
    if (!email || !password) return show('Enter email and password', 'error');
    setLoading(true);
    try {
      const res = await apiFetch<any>('/auth/admin/login', { method: 'POST', body: { email, password } });
      await secureSet(KEYS.ADMIN_TOKEN, res.access_token);
      show('Welcome back!', 'success');
      router.replace('/ngo');
    } catch (e: any) {
      show(e.message || 'Login failed', 'error');
    } finally { setLoading(false); }
  };

  return (
    <View style={styles.root}>
      <View style={styles.hero}>
        <Image
          source="https://images.unsplash.com/photo-1612531386530-97286d97c2d2?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHwyfHxjYWxtJTIwZG9jdG9yJTIwaGVhbHRoY2FyZSUyMHdvcmtlcnxlbnwwfHx8fDE3ODU1ODA1MDJ8MA&ixlib=rb-4.1.0&q=85"
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        <LinearGradient colors={["rgba(0,0,0,0.1)", "rgba(0,91,150,0.9)"]} style={StyleSheet.absoluteFill} />
        <SafeAreaView edges={['top']} style={styles.heroInner}>
          <Pressable testID="back-btn" onPress={() => router.back()} style={styles.backChip} hitSlop={8}>
            <Ionicons name="chevron-back" size={22} color="#fff" />
          </Pressable>
          <Text style={styles.title}>NGO Admin</Text>
          <Text style={styles.sub}>Manage inventory and patient requests</Text>
        </SafeAreaView>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Field
            testID="input-email"
            label="Email"
            placeholder="admin@ngo.org"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <View>
            <Field
              testID="input-password"
              label="Password"
              placeholder="Enter password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPw}
            />
            <Pressable testID="toggle-pw" onPress={() => setShowPw(!showPw)} style={styles.eye} hitSlop={8}>
              <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={20} color={theme.color.muted} />
            </Pressable>
          </View>
          <Text style={styles.hint}>Default demo credentials pre-filled for testing.</Text>
        </ScrollView>
        <View style={styles.footer}>
          <Button testID="login-btn" title="Login" onPress={login} loading={loading} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  hero: { height: 260 },
  heroInner: { flex: 1, padding: 20, justifyContent: 'flex-end' },
  backChip: { position: 'absolute', top: 16, left: 16, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 26 },
  sub: { color: 'rgba(255,255,255,0.9)', fontSize: 13, marginTop: 4 },
  body: { padding: 24, gap: 14 },
  eye: { position: 'absolute', right: 12, top: 34, padding: 8 },
  hint: { fontSize: 12, color: theme.color.muted, marginTop: 4 },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: theme.color.divider, backgroundColor: theme.color.surface, paddingBottom: 24 },
});
