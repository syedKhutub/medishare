import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const isWeb = Platform.OS === 'web';

export const secureGet = async (key: string): Promise<string | null> => {
  if (isWeb) {
    try { return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null; } catch { return null; }
  }
  return await SecureStore.getItemAsync(key);
};

export const secureSet = async (key: string, value: string) => {
  if (isWeb) {
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(key, value); } catch {}
    return;
  }
  await SecureStore.setItemAsync(key, value);
};

export const secureDelete = async (key: string) => {
  if (isWeb) {
    try { if (typeof localStorage !== 'undefined') localStorage.removeItem(key); } catch {}
    return;
  }
  await SecureStore.deleteItemAsync(key);
};

export { AsyncStorage };

export const KEYS = {
  ADMIN_TOKEN: 'ngo_admin_token',
  PATIENT_TOKEN: 'patient_token',
  PATIENT_INFO: 'patient_info',
  CART: 'patient_cart',
};
