import React, { useContext, useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { AuthContext, AuthProvider } from '../src/context/AuthContext';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';

// True when we are already on the screen we would redirect to. Without this
// the effect could call router.replace() on the current screen on every run,
// which remounts it and looks like a constant refresh.
const isAlreadyOn = (target, segments) => {
  const key = segments.join('/');
  if (target === '/login') return key === 'login';
  if (target === '/register-garage') return key === 'register-garage';
  if (target === '/pending-approval') return key === 'pending-approval';
  if (target === '/(tabs)') return segments[0] === '(tabs)';
  return false;
};

function RootLayoutNav() {
  const { user, garageProfile, loading } = useContext(AuthContext);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const inTabsGroup = segments[0] === '(tabs)';
    const isTicketScreen = segments[0] === 'ticket';

    let target = null;
    if (!user) {
      target = '/login';
    } else if (!garageProfile) {
      target = '/register-garage';
    } else if (garageProfile.status === 'pending' || garageProfile.status === 'rejected') {
      target = '/pending-approval';
    } else if (garageProfile.status === 'approved' && !inTabsGroup && !isTicketScreen) {
      target = '/(tabs)';
    }

    // Never redirect to the screen we're already on.
    if (!target || isAlreadyOn(target, segments)) return;
    router.replace(target);
  }, [user, garageProfile, loading, segments, router]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#1B365D" />
        <Text style={{ marginTop: 12, color: '#1B365D', fontWeight: 'bold' }}>Loading Garage Portal...</Text>
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="register-garage" />
      <Stack.Screen name="pending-approval" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="ticket/[id]" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f4f6f9',
  },
});
