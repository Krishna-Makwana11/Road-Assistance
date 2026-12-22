import React, { useContext, useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { AuthContext, AuthProvider } from '../src/context/AuthContext';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';

function RootLayoutNav() {
  const { user, garageProfile, loading } = useContext(AuthContext);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const inTabsGroup = segments[0] === '(tabs)';

    if (!user) {
      // If not logged in, force redirect to login screen
      router.replace('/login');
    } else if (!garageProfile) {
      // If logged in but no garage profile submitted yet
      router.replace('/register-garage');
    } else if (garageProfile.status === 'pending' || garageProfile.status === 'rejected') {
      // If pending or rejected approval
      router.replace('/pending-approval');
    } else if (garageProfile.status === 'approved' && !inTabsGroup) {
      // If approved, send to main dashboard
      router.replace('/(tabs)');
    }
  }, [user, garageProfile, loading, segments]);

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
