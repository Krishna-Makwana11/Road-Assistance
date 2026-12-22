import React, { useContext } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { AuthContext } from '../../src/context/AuthContext';

export default function ProfileScreen() {
  const { garageProfile, logout } = useContext(AuthContext);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.garageName}>{garageProfile?.garageName || 'Garage Owner'}</Text>
        <Text style={styles.ownerName}>Owner: {garageProfile?.ownerName || 'N/A'}</Text>
        <Text style={styles.infoText}>Phone: {garageProfile?.phone || 'N/A'}</Text>
        <Text style={styles.infoText}>Address: {garageProfile?.address || 'N/A'}</Text>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#f4f6f9', flexGrow: 1, justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 24, alignItems: 'center' },
  garageName: { fontSize: 22, fontWeight: 'bold', color: '#1B365D', marginBottom: 4 },
  ownerName: { fontSize: 14, color: '#627d98', marginBottom: 16 },
  infoText: { fontSize: 14, color: '#334e68', marginBottom: 8 },
  logoutButton: { backgroundColor: '#dc2626', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 8, marginTop: 20 },
  logoutText: { color: '#fff', fontSize: 15, fontWeight: 'bold' }
});
