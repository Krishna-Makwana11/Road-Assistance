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
import LocationPickerModal from '../src/components/LocationPickerModal';

export default function RegisterGarageScreen() {
  const { user, setGarageProfile } = useContext(AuthContext);
  const router = useRouter();

  const [garageName, setGarageName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [selectedServices, setSelectedServices] = useState([]);

  // Location state: default coordinates (e.g., center of city) if user types address manually
  const [lat, setLat] = useState('28.6139');
  const [lng, setLng] = useState('77.2090');

  const [shopPhoto, setShopPhoto] = useState(null);
  const [loadingLoc, setLoadingLoc] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [mapPickerVisible, setMapPickerVisible] = useState(false);
  const [locationConfirmed, setLocationConfirmed] = useState(false);

  const toggleService = (key) => {
    if (selectedServices.includes(key)) {
      setSelectedServices(selectedServices.filter(s => s !== key));
    } else {
      setSelectedServices([...selectedServices, key]);
    }
  };

  const getAutoLocation = async () => {
    setLoadingLoc(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required.');
        setLoadingLoc(false);
        return;
      }
      let loc = await Location.getCurrentPositionAsync({});
      setLat(loc.coords.latitude.toString());
      setLng(loc.coords.longitude.toString());
      setLocationConfirmed(true);
      Alert.alert('Success', 'GPS location captured automatically!');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
    setLoadingLoc(false);
  };

  const pickFromMap = (lat, lng) => {
    if (lat == null || lng == null) return;
    setLat(String(lat));
    setLng(String(lng));
    setLocationConfirmed(true);
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.3,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setShopPhoto(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const handleRegister = async () => {
    if (!garageName || !ownerName || !phone || !address || selectedServices.length === 0) {
      Alert.alert('Missing Fields', 'Please fill all details and select at least one service.');
      return;
    }
    if (!locationConfirmed) {
      Alert.alert('Location Required', 'Please set the shop location using "Use Current GPS Location" or "Pick on Map".');
      return;
    }

    setSubmitting(true);
    try {
      const parsedLat = parseFloat(lat) || 28.6139;
      const parsedLng = parseFloat(lng) || 77.2090;
      const hash = geohashForLocation([parsedLat, parsedLng]);

      const garageData = {
        garageName,
        ownerName,
        phone,
        address, // City/Area name typed by the user
        services: selectedServices,
        location: { lat: parsedLat, lng: parsedLng, geohash: hash },
        licenseUrl: shopPhoto || '',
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

        <TextInput style={styles.input} placeholder="Garage Name" placeholderTextColor="#94a3b8" value={garageName} onChangeText={setGarageName} />
        <TextInput style={styles.input} placeholder="Owner Full Name" placeholderTextColor="#94a3b8" value={ownerName} onChangeText={setOwnerName} />
        <TextInput style={styles.input} placeholder="Phone Number" placeholderTextColor="#94a3b8" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />

        {/* Simple address/location text input */}
        <TextInput style={styles.input} placeholder="Shop Location / Area (e.g. MG Road, Mumbai)" placeholderTextColor="#94a3b8" value={address} onChangeText={setAddress} />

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

        <TouchableOpacity style={styles.locButton} onPress={getAutoLocation} disabled={loadingLoc}>
          {loadingLoc ? <ActivityIndicator color="#fff" /> : <Text style={styles.locButtonText}>📍 Use Current GPS Location</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.mapButton} onPress={() => setMapPickerVisible(true)}>
          <Text style={styles.mapButtonText}>🗺️ Pick Shop Location on Map</Text>
        </TouchableOpacity>

        <Text style={styles.locationHint}>
          {locationConfirmed
            ? `Shop coordinates: ${lat}, ${lng} (tap another option above to change it)`
            : 'No shop location set yet. Choose your current location or drop a pin on the map.'}
        </Text>

        <TouchableOpacity style={styles.photoButton} onPress={pickImage}>
          <Text style={styles.photoButtonText}>{shopPhoto ? '📷 Shop Photo Added' : '📷 Upload Shop Photo'}</Text>
        </TouchableOpacity>

        {shopPhoto && <Image source={{ uri: shopPhoto }} style={styles.previewImage} />}

        <TouchableOpacity style={styles.submitButton} onPress={handleRegister} disabled={submitting}>
          {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitButtonText}>Submit Registration</Text>}
        </TouchableOpacity>
      </View>

      <LocationPickerModal
        visible={mapPickerVisible}
        onSelect={pickFromMap}
        onClose={() => setMapPickerVisible(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#f4f6f9', flexGrow: 1, justifyContent: 'center' },
  card: { backgroundColor: '#fff', padding: 24, borderRadius: 16, borderWidth: 0.5, borderColor: '#d9e2ec' },
  title: { fontSize: 22, fontWeight: 'bold', color: '#1B365D', marginBottom: 20, textAlign: 'center' },
  input: { backgroundColor: '#f8fafc', borderWidth: 0.5, borderColor: '#cbd5e1', padding: 12, borderRadius: 8, marginBottom: 12, color: '#1e293b' },
  sectionLabel: { fontSize: 14, fontWeight: '600', color: '#1B365D', marginBottom: 8 },
  servicesGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 },
  serviceChip: { borderWidth: 0.5, borderColor: '#cbd5e1', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, marginRight: 8, marginBottom: 8, backgroundColor: '#f8fafc' },
  serviceChipSelected: { backgroundColor: '#1B365D', borderColor: '#1B365D' },
  serviceChipText: { color: '#475569', fontSize: 13 },
  serviceChipTextSelected: { color: '#fff', fontWeight: 'bold' },
  locButton: { backgroundColor: '#2563eb', padding: 12, borderRadius: 8, alignItems: 'center', marginBottom: 8 },
  locButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  mapButton: { backgroundColor: '#1B365D', padding: 12, borderRadius: 8, alignItems: 'center', marginBottom: 12 },
  mapButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  locationHint: { fontSize: 11, color: '#627d98', textAlign: 'center', marginBottom: 12, lineHeight: 15 },
  photoButton: { backgroundColor: '#e0f2fe', padding: 12, borderRadius: 8, alignItems: 'center', marginBottom: 12 },
  photoButtonText: { color: '#1B365D', fontWeight: 'bold', fontSize: 13 },
  previewImage: { width: '100%', height: 120, borderRadius: 8, marginBottom: 12, resizeMode: 'cover' },
  submitButton: { backgroundColor: '#1B365D', padding: 14, borderRadius: '8px', alignItems: 'center', marginTop: 6 },
  submitButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 15 }
});
