import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '@/src/theme';
import { Field } from '@/src/ui/Field';
import { Button } from '@/src/ui/Button';
import { useToast } from '@/src/ui/ToastProvider';
import { apiFetch } from '@/src/api';
import { secureSet, KEYS } from '@/src/storage';

type Mode = 'register' | 'login';
type Step = 'form' | 'otp';

export default function PatientAuth() {
  const router = useRouter();
  const { show } = useToast();
  const [mode, setMode] = useState<Mode>('register');
  const [step, setStep] = useState<Step>('form');
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');

  const [challengeId, setChallengeId] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [otp, setOtp] = useState('');

  const requestOtp = async () => {
    if (!mobile.trim() || mobile.trim().length < 6) return show('Enter a valid mobile number', 'error');
    if (mode === 'register' && (!name.trim() || !address.trim())) return show('Please fill all fields', 'error');
    setLoading(true);
    try {
      const path = mode === 'register' ? '/auth/patient/register' : '/auth/patient/login';
      const body = mode === 'register' ? { name: name.trim(), mobile: mobile.trim(), address: address.trim() } : { mobile: mobile.trim() };
      const res = await apiFetch<any>(path, { method: 'POST', body });
      setChallengeId(res.challenge_id);
      setDemoOtp(res.demo_otp);
      setOtp(''); // clear
      setStep('otp');
      show(`OTP sent (demo): ${res.demo_otp}`, 'info');
    } catch (e: any) {
      show(e.message || 'Failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    if (otp.length < 4) return show('Enter the OTP', 'error');
    setLoading(true);
    try {
      const res = await apiFetch<any>('/auth/patient/verify-otp', {
        method: 'POST',
        body: { challenge_id: challengeId, otp },
      });
      await secureSet(KEYS.PATIENT_TOKEN, res.access_token);
      await secureSet(KEYS.PATIENT_INFO, JSON.stringify(res.patient));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      show('Welcome!', 'success');
      router.replace('/patient');
    } catch (e: any) {
      show(e.message || 'Invalid OTP', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable testID="back-btn" onPress={() => (step === 'otp' ? setStep('form') : router.back())} hitSlop={10}>
            <Ionicons name="chevron-back" size={26} color={theme.color.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>{step === 'otp' ? 'Verify OTP' : mode === 'register' ? 'Create account' : 'Login'}</Text>
          <View style={{ width: 26 }} />
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {step === 'form' ? (
            <>
              <View style={styles.tabs}>
                <Pressable
                  testID="tab-register"
                  onPress={() => setMode('register')}
                  style={[styles.tab, mode === 'register' && styles.tabActive]}
                >
                  <Text style={[styles.tabTxt, mode === 'register' && styles.tabTxtActive]}>Register</Text>
                </Pressable>
                <Pressable
                  testID="tab-login"
                  onPress={() => setMode('login')}
                  style={[styles.tab, mode === 'login' && styles.tabActive]}
                >
                  <Text style={[styles.tabTxt, mode === 'login' && styles.tabTxtActive]}>Login</Text>
                </Pressable>
              </View>

              <Text style={styles.hint}>
                {mode === 'register'
                  ? 'Share your details so the NGO can reach and deliver equipment to you.'
                  : 'Enter your registered mobile number to receive an OTP.'}
              </Text>

              {mode === 'register' && (
                <Field testID="input-name" label="Full name" placeholder="e.g. Rahul Sharma" value={name} onChangeText={setName} />
              )}
              <Field
                testID="input-mobile"
                label="Mobile number"
                placeholder="10-digit mobile"
                value={mobile}
                onChangeText={setMobile}
                keyboardType="phone-pad"
                maxLength={15}
              />
              {mode === 'register' && (
                <Field
                  testID="input-address"
                  label="Delivery address"
                  placeholder="House / street / city / pincode"
                  value={address}
                  onChangeText={setAddress}
                  multiline
                  style={{ minHeight: 88, textAlignVertical: 'top' as any, paddingTop: 12 }}
                />
              )}
            </>
          ) : (
            <>
              <Text style={styles.otpTitle}>Enter the 6-digit code</Text>
              <Text style={styles.hint}>Sent to +{mobile}. Demo OTP: <Text style={{ color: theme.color.brandPrimary }}>{demoOtp}</Text></Text>
              <Field
                testID="input-otp"
                label="OTP"
                placeholder="••••••"
                value={otp}
                onChangeText={setOtp}
                keyboardType="number-pad"
                maxLength={6}
              />
              <Pressable testID="resend-otp" onPress={requestOtp} style={{ paddingVertical: 6 }}>
                <Text style={{ color: theme.color.brandPrimary, fontSize: 13 }}>Resend OTP</Text>
              </Pressable>
            </>
          )}
        </ScrollView>

        <View style={styles.footer}>
          {step === 'form' ? (
            <Button testID="send-otp-btn" title="Send OTP" onPress={requestOtp} loading={loading} />
          ) : (
            <Button testID="verify-otp-btn" title="Verify & Continue" onPress={verifyOtp} loading={loading} />
          )}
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
  body: { padding: 24, gap: 16 },
  tabs: { flexDirection: 'row', backgroundColor: theme.color.surfaceSecondary, borderRadius: 12, padding: 4 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: theme.color.surface, ...theme.shadow.card },
  tabTxt: { color: theme.color.onSurfaceSecondary, fontSize: 14 },
  tabTxtActive: { color: theme.color.brandPrimary, fontWeight: '500' as any },
  hint: { fontSize: 13, color: theme.color.onSurfaceSecondary, lineHeight: 18 },
  otpTitle: { fontSize: 18, color: theme.color.onSurface, marginBottom: 4 },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: theme.color.divider, backgroundColor: theme.color.surface },
});
