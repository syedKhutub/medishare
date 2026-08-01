import { useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { KEYS } from './storage';

export type CartLine = { equipment_id: string; name: string; category: string; image_base64: string; quantity: number };

export const useCart = () => {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const raw = await AsyncStorage.getItem(KEYS.CART);
    setCart(raw ? JSON.parse(raw) : []);
    setLoaded(true);
  }, []);

  useEffect(() => { load(); }, [load]);

  const persist = async (next: CartLine[]) => {
    setCart(next);
    await AsyncStorage.setItem(KEYS.CART, JSON.stringify(next));
  };

  const add = async (line: CartLine) => {
    const idx = cart.findIndex((c) => c.equipment_id === line.equipment_id);
    let next: CartLine[];
    if (idx >= 0) {
      next = cart.map((c, i) => i === idx ? { ...c, quantity: c.quantity + line.quantity } : c);
    } else {
      next = [...cart, line];
    }
    await persist(next);
  };

  const remove = async (equipment_id: string) => {
    await persist(cart.filter((c) => c.equipment_id !== equipment_id));
  };

  const setQty = async (equipment_id: string, qty: number) => {
    if (qty <= 0) return remove(equipment_id);
    await persist(cart.map((c) => c.equipment_id === equipment_id ? { ...c, quantity: qty } : c));
  };

  const clear = async () => { await persist([]); };

  return { cart, add, remove, setQty, clear, reload: load, loaded };
};
