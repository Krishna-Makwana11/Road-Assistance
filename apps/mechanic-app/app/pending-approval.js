import React, { useContext } from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { AuthContext } from '../src/context/AuthContext';

export default function PendingApprovalScreen() {
  const { garageProfile, logout } = useContext(AuthContext);

  const isRejected = garageProfile?.status === 'rejected';

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.icon}>{isRejected ? '❌' : '⏳'}</Text>
        <Text style={styles.title}>{isRejected ? 'Registration Rejected' : 'Waiting for Approval'}</Text>
        <Text style={styles.message}>
          {isRejected
            ? 'Unfortunately, your garage registration was rejected by the admin. Please contact support or register again.'
            : 'Your garage details have been submitted successfully. An administrator is currently reviewing your documents and location. You will be able to receive tickets once approved.'}
        </Text>

        <TouchableOpacity style={styles.logoutButton} onPress={logout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#fff',
    padding: 28,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  icon: {
    fontSize: 50,
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1e272e',
    marginBottom: 12,
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    color: '#718093',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  logoutButton: {
    backgroundColor: '#f1f2f6',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 8,
  },
  logoutText: {
    color: '#e74c3c',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
