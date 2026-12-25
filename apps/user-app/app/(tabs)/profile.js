import React, { useContext } from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { AuthContext } from '../../src/context/AuthContext';

export default function ProfileScreen() {
  const { userData, logout } = useContext(AuthContext);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile</Text>
      <View style={styles.infoCard}>
        <Text style={styles.label}>Full Name:</Text>
        <Text style={styles.value}>{userData?.name}</Text>

        <Text style={[styles.label, { marginTop: 16 }]}>Phone Number:</Text>
        <Text style={styles.value}>{userData?.phone}</Text>

        <Text style={[styles.label, { marginTop: 16 }]}>Email Address:</Text>
        <Text style={styles.value}>{userData?.email}</Text>
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: '#F8FAFC' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#1E3A8A', marginBottom: 24 },
  infoCard: { backgroundColor: '#FFF', padding: 20, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  label: { fontSize: 14, color: '#64748B', fontWeight: '600' },
  value: { fontSize: 18, color: '#1E293B', marginTop: 4 },
  logoutButton: { backgroundColor: '#EF4444', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 'auto' },
  logoutText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' }
});
