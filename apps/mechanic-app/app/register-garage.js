import React, { useState, useContext } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Image } from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { geohashForLocation } from 'geofire-common';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../src/firebase/config';
import { AuthContext } from '../src/context/AuthContext';
import { SERVICE_TYPES } from '../src/constants';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function RegisterGarageScreen() {
  const { user, setGarageProfile } = useContext(AuthContext);
  const router = useRouter();

  const [garageName, setGarageName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [selectedServices, setSelectedServices] = useState([]);
  const [location, setLocation] = useState(null);
  const [shopPhoto, setShopPhoto] = useState(null);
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

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.3, // Compressed to keep document size small
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setShopPhoto(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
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
        licenseUrl: shopPhoto || '', // Storing image as Base64 directly in Firestore (100% free, no Storage bucket needed)
        shopPhotoUrl: shopPhoto || '',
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

        <TextInput style={styles.input} placeholder="Garage Name" placeholderTextColor="#94a3b8" value={garageName} onChangeText={setGarageName} />
        <TextInput style={styles.input} placeholder="Owner Full Name" placeholderTextColor="#94a3b8" value={ownerName} onChangeText={setOwnerName} />
        <TextInput style={styles.input} placeholder="Contact Phone Number" placeholderTextColor="#94a3b8" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
        <TextInput style={styles.input} placeholder="Shop Street Address" placeholderTextColor="#94a3b8" value={address} onChangeText={setAddress} />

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

        <TouchableOpacity style={styles.photoButton} onPress={pickImage}>
          <Ionicons name="image-outline" size={20} color="#1B365D" style={{ marginRight: 6 }} />
          <Text style={styles.photoButtonText}>{shopPhoto ? 'Change Shop Photo / License' : 'Upload Shop Photo / License'}</Text>
        </TouchableOpacity>

        {shopPhoto && (
          <Image source={{ uri: shopPhoto }} style={styles.previewImage} />
        )}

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
    backgroundColor: '#f4f6f9',
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 16,
    borderWidth: 0.5,
    borderColor: '#d9e2ec',
    shadowColor: '#1B365D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1B365D',
    marginBottom: 4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: '#627d98',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 0.5,
    borderColor: '#cbd5e1',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 15,
    marginBottom: 14,
    color: '#1e293b',
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1B365D',
    marginBottom: 8,
    marginTop: 6,
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  serviceChip: {
    borderWidth: 0.5,
    borderColor: '#cbd5e1',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: '#f8fafc',
  },
  serviceChipSelected: {
    backgroundColor: '#1B365D',
    borderColor: '#1B365D',
  },
  serviceChipText: {
    color: '#475569',
    fontSize: 13,
  },
  serviceChipTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
  },
  locButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  locButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  photoButton: {
    flexDirection: 'row',
    backgroundColor: '#e0f2fe',
    borderWidth: 0.5,
    borderColor: '#bae6fd',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  photoButtonText: {
    color: '#1B365D',
    fontWeight: 'bold',
    fontSize: 14,
  },
  previewImage: {
    width: '100%',
    height: 150,
    borderRadius: 8,
    marginBottom: 14,
    resizeMode: 'cover',
  },
  submitButton: {
    backgroundColor: '#1B365D',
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
