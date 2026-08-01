import React from 'react';
import { Stack } from 'expo-router';

export default function NgoStack() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#fff' } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="login" />
      <Stack.Screen name="equipment/edit" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
