import React, { useState, useContext } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import * as Location from 'expo-location';
import { geohashForLocation } from 'geofire-common';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../src/firebase/config';
import { AuthContext } from '../src/context/AuthContext';
import { SERVICE_TYPES } from '../src/constants';
import { useRouter } from 'expo-router';

export default function RegisterGarageScreen() {
  const { user, setGarageProfile } = useContext(AuthContext);
  const router = useRouter();

  const [garageName, setGarageName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [selectedServices, setSelectedServices] = useState([]);
  const [location, setLocation] = useState(null);
  const [loadingLoc, setLoadingLoc] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const toggleService = (key) => {
    if (selectedServices.includes(key)) {
      setSelectedServices(selectedServices.filter(s => s !== key));
    } else {
      setSelectedServices([...selectedServices, key]);
    }
  };

  const getLocation = async () => {
    setLoadingLoc(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required to set shop coordinates.');
        setLoadingLoc(false);
        return;
      }
      let loc = await Location.getCurrentPositionAsync({});
      setLocation({
        lat: loc.coords.latitude,
        lng: loc.coords.longitude,
      });
      Alert.alert('Success', 'Shop GPS location captured successfully!');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
    setLoadingLoc(false);
  };

  const handleRegister = async () => {
    if (!garageName || !ownerName || !phone || !address || selectedServices.length === 0 || !location) {
      Alert.alert('Missing Fields', 'Please fill all details, select at least one service, and capture your shop location.');
      return;
    }

    setSubmitting(true);
    try {
      const hash = geohashForLocation([location.lat, location.lng]);
      const garageData = {
        garageName,
        ownerName,
        phone,
        address,
        services: selectedServices,
        location: {
          lat: location.lat,
          lng: location.lng,
          geohash: hash,
        },
        licenseUrl: '', // Will be updated in document upload step
        shopPhotoUrl: '',
        status: 'pending',
        isOnline: false,
        createdAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'garages', user.uid), garageData);
      setGarageProfile({ id: user.uid, ...garageData });
      router.replace('/pending-approval');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
    setSubmitting(false);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Register Your Garage</Text>
        <Text style={styles.subtitle}>Provide your shop details to get verified.</Text>

        <TextInput style={styles.input} placeholder="Garage Name" placeholderTextColor="#888" value={garageName} onChangeText={setGarageName} />
        <TextInput style={styles.input} placeholder="Owner Full Name" placeholderTextColor="#888" value={ownerName} onChangeText={setOwnerName} />
        <TextInput style={styles.input} placeholder="Contact Phone Number" placeholderTextColor="#888" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
        <TextInput style={styles.input} placeholder="Shop Street Address" placeholderTextColor="#888" value={address} onChangeText={setAddress} />

        <Text style={styles.sectionLabel}>Select Services Offered:</Text>
        <View style={styles.servicesGrid}>
          {SERVICE_TYPES.map((service) => {
            const selected = selectedServices.includes(service.key);
            return (
              <TouchableOpacity
                key={service.key}
                style={[styles.serviceChip, selected && styles.serviceChipSelected]}
                onPress={() => toggleService(service.key)}
              >
                <Text style={[styles.serviceChipText, selected && styles.serviceChipTextSelected]}>{service.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={styles.locButton} onPress={getLocation} disabled={loadingLoc}>
          {loadingLoc ? <ActivityIndicator color="#fff" /> : <Text style={styles.locButtonText}>{location ? '📍 Location Captured' : '📍 Capture Shop GPS Location'}</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.submitButton} onPress={handleRegister} disabled={submitting}>
          {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitButtonText}>Submit Registration</Text>}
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
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e272e',
    marginBottom: 4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#808e9b',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#f1f2f6',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 16,
    marginBottom: 14,
    color: '#333',
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2f3640',
    marginBottom: 8,
    marginTop: 6,
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  serviceChip: {
    borderWidth: 1,
    borderColor: '#dcdde1',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: '#f1f2f6',
  },
  serviceChipSelected: {
    backgroundColor: '#e74c3c',
    borderColor: '#e74c3c',
  },
  serviceChipText: {
    color: '#57606f',
    fontSize: 13,
  },
  serviceChipTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
  },
  locButton: {
    backgroundColor: '#009432',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 14,
  },
  locButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  submitButton: {
    backgroundColor: '#e74c3c',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
