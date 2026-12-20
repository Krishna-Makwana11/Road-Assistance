import React, { useContext } from 'react';
import { Redirect, Stack } from 'expo-router';
import { AuthContext, AuthProvider } from '../src/context/AuthContext';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

function RootLayoutNav() {
  const { user, garageProfile, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {!user ? (
        // Not logged in -> Auth screens
        <Stack.Screen name="login" />
      ) : !garageProfile ? (
        // Logged in but no garage registration -> Register garage
        <Stack.Screen name="register-garage" />
      ) : garageProfile.status === 'pending' ? (
        // Waiting for admin approval
        <Stack.Screen name="pending-approval" />
      ) : garageProfile.status === 'rejected' ? (
        // Rejected status
        <Stack.Screen name="pending-approval" />
      ) : (
        // Approved -> Main App Tabs
        <Stack.Screen name="(tabs)" />
      )}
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
  },
});
