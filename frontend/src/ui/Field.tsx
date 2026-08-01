import React from 'react';
import { View, Text, TextInput, StyleSheet, TextInputProps } from 'react-native';
import { theme } from '../theme';

type Props = TextInputProps & {
  label?: string;
  error?: string;
};

export const Field: React.FC<Props> = ({ label, error, style, ...rest }) => {
  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={theme.color.muted}
        {...rest}
        style={[styles.input, error ? { borderColor: theme.color.error } : null, style]}
      />
      {error ? <Text style={styles.err}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 13, color: theme.color.onSurfaceSecondary, marginLeft: 2 },
  input: {
    borderWidth: 1,
    borderColor: theme.color.border,
    backgroundColor: theme.color.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: theme.color.onSurface,
    minHeight: 48,
  },
  err: { color: theme.color.error, fontSize: 12, marginLeft: 2 },
});
