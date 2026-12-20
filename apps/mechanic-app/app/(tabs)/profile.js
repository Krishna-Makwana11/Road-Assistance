import React, { useContext } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { AuthContext } from '../../src/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

export default function ProfileScreen() {
  const { garageProfile, logout } = useContext(AuthContext);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <View style={styles.avatarContainer}>
          <Ionicons name="business" size={48} color="#e74c3c" />
        </View>
        <Text style={styles.garageName}>{garageProfile?.garageName}</Text>
        <Text style={styles.ownerName}>Owner: {garageProfile?.ownerName}</Text>

        <View style={styles.infoRow}>
          <Ionicons name="call-outline" size={18} color="#718093" />
          <Text style={styles.infoText}>{garageProfile?.phone}</Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="location-outline" size={18} color="#718093" />
          <Text style={styles.infoText}>{garageProfile?.address}</Text>
        </View>

        <Text style={styles.sectionTitle}>Services Offered</Text>
        <View style={styles.servicesRow}>
          {garageProfile?.services?.map((service, idx) => (
            <View key={idx} style={styles.serviceBadge}>
              <Text style={styles.serviceText}>{service.toUpperCase()}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={logout}>
          <Ionicons name="log-out-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#f5f6fa',
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fdf2f2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  garageName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1e272e',
    marginBottom: 4,
    textAlign: 'center',
  },
  ownerName: {
    fontSize: 14,
    color: '#718093',
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  infoText: {
    fontSize: 15,
    color: '#2f3640',
    marginLeft: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e272e',
    marginTop: 20,
    marginBottom: 10,
    alignSelf: 'flex-start',
  },
  servicesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignSelf: 'flex-start',
    marginBottom: 30,
  },
  serviceBadge: {
    backgroundColor: '#f1f2f6',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 6,
    marginBottom: 6,
  },
  serviceText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#57606f',
  },
  logoutButton: {
    flexDirection: 'row',
    backgroundColor: '#e74c3c',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  logoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
