import React, { useState, useContext } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AuthContext } from '../src/context/AuthContext';
import { getCurrentLocation } from '../src/services/locationService';
import { SERVICE_TYPES, VEHICLE_TYPES } from '../src/constants';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../src/firebase/config';
import { Ionicons } from '@expo/vector-icons';

export default function RaiseTicketScreen() {
  const { garageId, garageName } = useLocalSearchParams();
  const { user, userData } = useContext(AuthContext); // user contains the actual UID
  const router = useRouter();

  const [vehicleType, setVehicleType] = useState('car');
  const [serviceType, setServiceType] = useState('puncture');
  const [issue, setIssue] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRaiseTicket = async () => {
    if (!issue.trim()) {
      Alert.alert('Error', 'Please describe your issue');
      return;
    }

    if (!user?.uid) {
      Alert.alert('Error', 'User authentication error. Please login again.');
      return;
    }

    setLoading(true);
    try {
      const coords = await getCurrentLocation();
      if (!coords) {
        setLoading(false);
        return;
      }

      const ticketData = {
        userId: user.uid, // Fixed: Now using actual UID instead of "anonymous"
        garageId: garageId || 'general',
        customerName: userData?.name || 'Customer',
        customerPhone: userData?.phone || '',
        issue,
        serviceType,
        vehicleType,
        customerLocation: {
          lat: coords.lat,
          lng: coords.lng,
        },
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'tickets'), ticketData);
      setLoading(false);

      Alert.alert('Success', 'Roadside assistance ticket raised successfully!', [
        { text: 'View Status', onPress: () => router.replace(`/ticket/${docRef.id}`) }
      ]);
    } catch (err) {
      setLoading(false);
      Alert.alert('Error', err.message);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Request Assistance</Text>
      {garageName && <Text style={styles.subtitle}>Garage: {garageName}</Text>}

      <Text style={styles.label}>Select Vehicle Type</Text>
      <View style={styles.row}>
        {VEHICLE_TYPES.map((v) => (
          <TouchableOpacity
            key={v.id}
            style={[styles.chip, vehicleType === v.id && styles.activeChip]}
            onPress={() => setVehicleType(v.id)}
          >
            <Text style={[styles.chipText, vehicleType === v.id && styles.activeChipText]}>{v.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>What Help Do You Need?</Text>
      <View style={styles.serviceGrid}>
        {SERVICE_TYPES.map((s) => (
          <TouchableOpacity
            key={s.id}
            style={[styles.serviceCard, serviceType === s.id && styles.activeServiceCard]}
            onPress={() => setServiceType(s.id)}
          >
            <Ionicons name={s.icon} size={24} color={serviceType === s.id ? '#FFF' : '#1E3A8A'} />
            <Text style={[styles.serviceLabel, serviceType === s.id && styles.activeServiceLabel]}>{s.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Describe Issue Details</Text>
      <TextInput
        style={styles.textArea}
        placeholder="e.g. Front tyre burst on highway, need quick help"
        placeholderTextColor="#94A3B8"
        value={issue}
        onChangeText={setIssue}
        multiline
        numberOfLines={4}
      />

      <TouchableOpacity style={styles.submitButton} onPress={handleRaiseTicket} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.submitText}>Submit Ticket & Find Mechanic</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, backgroundColor: '#F8FAFC', flexGrow: 1 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#1E3A8A' },
  subtitle: { fontSize: 16, color: '#64748B', marginBottom: 20 },
  label: { fontSize: 15, fontWeight: '600', color: '#334155', marginTop: 16, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 10 },
  chip: { flex: 1, paddingVertical: 12, backgroundColor: '#FFF', borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1', alignItems: 'center' },
  activeChip: { backgroundColor: '#1E3A8A', borderColor: '#1E3A8A' },
  chipText: { color: '#334155', fontWeight: '600' },
  activeChipText: { color: '#FFF' },
  serviceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  serviceCard: { width: '30%', backgroundColor: '#FFF', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center', aspectRatio: 1 },
  activeServiceCard: { backgroundColor: '#1E3A8A', borderColor: '#1E3A8A' },
  serviceLabel: { fontSize: 11, color: '#1E293B', textAlign: 'center', marginTop: 6, fontWeight: '600' },
  activeServiceLabel: { color: '#FFF' },
  textArea: { backgroundColor: '#FFF', padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1', textAlignVertical: 'top', height: 100, fontSize: 16, marginTop: 4 },
  submitButton: { backgroundColor: '#16A34A', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 30, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5, elevation: 3 },
  submitText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' }
});
