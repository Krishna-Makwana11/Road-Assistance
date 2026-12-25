import React, { useContext, useEffect } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { AuthContext, AuthProvider } from '../src/context/AuthContext';

function RootLayoutNav() {
  const { user, loading } = useContext(AuthContext);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    // Check karein ki user authenticated screens par hai ya nahi
    const inAuthGroup = segments[0] === '(tabs)' || segments[0] === 'garage' || segments[0] === 'ticket';

    if (!user && inAuthGroup) {
      // Agar login nahi hai, toh login page par bhejein
      router.replace('/login');
    } else if (user && (segments[0] === 'login' || segments[0] === 'register' || !segments[0])) {
      // Agar logged in hai, toh home page par bhejein
      router.replace('/(tabs)');
    }
  }, [user, loading, segments]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#1E3A8A" />
      </View>
    );
  }

  return <Slot />;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}
