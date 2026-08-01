import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../theme';

type Kind = 'success' | 'error' | 'warning' | 'info' | 'muted';

export const StatusPill: React.FC<{ label: string; kind: Kind; testID?: string }> = ({ label, kind, testID }) => {
  const map: Record<Kind, { bg: string; fg: string }> = {
    success: { bg: '#E6F8ED', fg: theme.color.success },
    error: { bg: '#FFE9E7', fg: theme.color.error },
    warning: { bg: '#FFF3E0', fg: theme.color.warning },
    info: { bg: '#E5F0FA', fg: theme.color.brandPrimary },
    muted: { bg: theme.color.surfaceSecondary, fg: theme.color.onSurfaceSecondary },
  };
  const s = map[kind];
  return (
    <View testID={testID} style={[styles.pill, { backgroundColor: s.bg }]}>
      <View style={[styles.dot, { backgroundColor: s.fg }]} />
      <Text style={[styles.txt, { color: s.fg }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  dot: { width: 6, height: 6, borderRadius: 3 },
  txt: { fontSize: 12, fontWeight: '500' as any },
});
