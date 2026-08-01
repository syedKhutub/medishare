import React, { createContext, useContext, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Animated, Pressable } from 'react-native';
import { theme } from '../theme';
import { Ionicons } from '@expo/vector-icons';

type ToastKind = 'success' | 'error' | 'info';
type Toast = { id: number; msg: string; kind: ToastKind };

type Ctx = {
  show: (msg: string, kind?: ToastKind) => void;
  confirm: (opts: ConfirmOpts) => void;
};

type ConfirmOpts = {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
};

const ToastCtx = createContext<Ctx | null>(null);

export const useToast = () => {
  const c = useContext(ToastCtx);
  if (!c) throw new Error('ToastProvider missing');
  return c;
};

let nextId = 1;

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmOpts | null>(null);

  const show = useCallback((msg: string, kind: ToastKind = 'info') => {
    const id = nextId++;
    setToasts((prev) => [...prev, { id, msg, kind }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000);
  }, []);

  const confirm = useCallback((opts: ConfirmOpts) => setConfirmState(opts), []);

  return (
    <ToastCtx.Provider value={{ show, confirm }}>
      {children}
      <View pointerEvents="box-none" style={styles.toastContainer}>
        {toasts.map((t) => (
          <View key={t.id} style={[styles.toast, kindStyle(t.kind)]} testID={`toast-${t.kind}`}>
            <Ionicons
              name={t.kind === 'success' ? 'checkmark-circle' : t.kind === 'error' ? 'alert-circle' : 'information-circle'}
              size={20}
              color="#fff"
            />
            <Text style={styles.toastText}>{t.msg}</Text>
          </View>
        ))}
      </View>
      {confirmState && (
        <View style={styles.confirmOverlay} testID="confirm-modal">
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setConfirmState(null)} />
          <View style={styles.confirmBox}>
            <Text style={styles.confirmTitle}>{confirmState.title}</Text>
            {confirmState.message ? <Text style={styles.confirmMsg}>{confirmState.message}</Text> : null}
            <View style={styles.confirmRow}>
              <Pressable
                testID="confirm-cancel"
                style={[styles.confirmBtn, styles.confirmCancel]}
                onPress={() => setConfirmState(null)}
              >
                <Text style={styles.confirmCancelText}>{confirmState.cancelText || 'Cancel'}</Text>
              </Pressable>
              <Pressable
                testID="confirm-ok"
                style={[styles.confirmBtn, confirmState.destructive ? styles.confirmDestructive : styles.confirmPrimary]}
                onPress={async () => {
                  const fn = confirmState.onConfirm;
                  setConfirmState(null);
                  await fn();
                }}
              >
                <Text style={styles.confirmPrimaryText}>{confirmState.confirmText || 'Confirm'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </ToastCtx.Provider>
  );
};

function kindStyle(kind: ToastKind) {
  switch (kind) {
    case 'success': return { backgroundColor: theme.color.success };
    case 'error': return { backgroundColor: theme.color.error };
    default: return { backgroundColor: theme.color.info };
  }
}

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 8,
    zIndex: 9999,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    maxWidth: '90%',
  },
  toastText: { color: '#fff', fontSize: 14, flexShrink: 1 },
  confirmOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    zIndex: 9999,
  },
  confirmBox: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: theme.color.surface,
    borderRadius: 20,
    padding: 24,
  },
  confirmTitle: { fontSize: 18, color: theme.color.onSurface, marginBottom: 8, fontWeight: '500' as any },
  confirmMsg: { fontSize: 14, color: theme.color.onSurfaceSecondary, marginBottom: 20, lineHeight: 20 },
  confirmRow: { flexDirection: 'row', gap: 12 },
  confirmBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  confirmCancel: { backgroundColor: theme.color.surfaceSecondary },
  confirmCancelText: { color: theme.color.onSurface, fontSize: 15 },
  confirmPrimary: { backgroundColor: theme.color.brandPrimary },
  confirmDestructive: { backgroundColor: theme.color.error },
  confirmPrimaryText: { color: '#fff', fontSize: 15 },
});
