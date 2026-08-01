import React from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { theme } from '../theme';

type Props = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'success';
  testID?: string;
  icon?: React.ReactNode;
  fullWidth?: boolean;
};

export const Button: React.FC<Props> = ({ title, onPress, loading, disabled, variant = 'primary', testID, icon, fullWidth = true }) => {
  const isDisabled = disabled || loading;
  const bg = variant === 'primary' ? theme.color.brandPrimary
    : variant === 'danger' ? theme.color.error
    : variant === 'success' ? theme.color.success
    : 'transparent';
  const border = variant === 'outline' ? theme.color.brandPrimary : 'transparent';
  const color = variant === 'outline' || variant === 'ghost' ? theme.color.brandPrimary : '#fff';

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, borderColor: border, borderWidth: variant === 'outline' ? 1 : 0 },
        fullWidth && { alignSelf: 'stretch' },
        pressed && !isDisabled && { opacity: 0.85 },
        isDisabled && { opacity: 0.5 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text style={[styles.txt, { color }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  txt: { fontSize: 15, fontWeight: '500' as any },
});
