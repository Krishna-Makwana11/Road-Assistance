import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Linking, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getGarageDetails } from '../../src/services/garageService';
import { Ionicons } from '@expo/vector-icons';

export default function GarageDetailScreen() {
  const { id } = useLocalSearchParams();
  const [garage, setGarage] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const data = await getGarageDetails(id);
      setGarage(data);
      setLoading(false);
    })();
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1E3A8A" />
      </View>
    );
  }

  if (!garage) {
    return (
      <View style={styles.center}>
        <Text style={{ color: '#64748B' }}>Garage not found.</Text>
      </View>
    );
  }

  const handleCall = () => {
    if (garage.phone) {
      Linking.openURL(`tel:${garage.phone}`);
    } else {
      Alert.alert('Error', 'Phone number not available');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{garage.garageName}</Text>
        <Text style={styles.owner}>Owner: {garage.ownerName}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Address</Text>
        <Text style={styles.value}>{garage.address}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Services Offered</Text>
        <View style={styles.servicesRow}>
          {garage.services?.map((s, index) => (
            <View key={index} style={styles.serviceChip}>
              <Text style={styles.serviceText}>{s}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.callButton} onPress={handleCall}>
          <Ionicons name="call" size={20} color="#FFF" style={{ marginRight: 8 }} />
          <Text style={styles.buttonText}>Call Garage</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.requestButton}
          onPress={() => router.push({ pathname: '/raise-ticket', params: { garageId: garage.id, garageName: garage.garageName } })}
        >
          <Ionicons name="construct" size={20} color="#FFF" style={{ marginRight: 8 }} />
          <Text style={styles.buttonText}>Request Assistance</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, backgroundColor: '#F8FAFC', flexGrow: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { marginBottom: 24 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#1E3A8A' },
  owner: { fontSize: 16, color: '#64748B', marginTop: 4 },
  section: { backgroundColor: '#FFF', padding: 16, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  label: { fontSize: 14, fontWeight: '600', color: '#64748B', marginBottom: 8 },
  value: { fontSize: 16, color: '#1E293B' },
  servicesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  serviceChip: { backgroundColor: '#EFF6FF', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  serviceText: { color: '#1E3A8A', fontSize: 13, fontWeight: '600' },
  actions: { marginTop: 'auto', gap: 12 },
  callButton: { backgroundColor: '#16A34A', padding: 16, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  requestButton: { backgroundColor: '#1E3A8A', padding: 16, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' }
});
