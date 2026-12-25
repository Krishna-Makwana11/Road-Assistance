import React, { useContext, useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView, Image, TextInput,
  Alert, ActivityIndicator,
} from 'react-native';
import * as Location from 'expo-location';
import { geohashForLocation } from 'geofire-common';
import { collection, query, where, getDocs, doc, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../../src/firebase/config';
import { AuthContext } from '../../src/context/AuthContext';
import LocationPickerModal from '../../src/components/LocationPickerModal';

export default function ProfileScreen() {
  const { user, garageProfile, setGarageProfile, logout } = useContext(AuthContext);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [mapPickerVisible, setMapPickerVisible] = useState(false);

  const [editGarageName, setEditGarageName] = useState('');
  const [editOwnerName, setEditOwnerName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editLat, setEditLat] = useState(null);
  const [editLng, setEditLng] = useState(null);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const startEditing = () => {
    setEditGarageName(garageProfile?.garageName || '');
    setEditOwnerName(garageProfile?.ownerName || '');
    setEditPhone(garageProfile?.phone || '');
    setEditAddress(garageProfile?.address || '');
    setEditLat(garageProfile?.location?.lat ?? null);
    setEditLng(garageProfile?.location?.lng ?? null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setGpsLoading(false);
  };

  const updateGpsLocation = async () => {
    setGpsLoading(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required to update your shop location.');
        return;
      }
      let loc = await Location.getCurrentPositionAsync({});
      setEditLat(loc.coords.latitude);
      setEditLng(loc.coords.longitude);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setGpsLoading(false);
    }
  };

  const handleMapPick = (lat, lng) => {
    // lat/lng come from the map picker callback (see LocationPickerModal)
    if (lat != null && lng != null) {
      setEditLat(lat);
      setEditLng(lng);
    }
  };

  const saveChanges = async () => {
    if (!editGarageName.trim() || !editOwnerName.trim() || !editPhone.trim() || !editAddress.trim()) {
      Alert.alert('Missing Fields', 'Please fill garage name, owner name, phone and address.');
      return;
    }
    if (editLat == null || editLng == null) {
      Alert.alert('Location Missing', 'Please set the shop location using "Use Current GPS Location" or "Pick on Map" before saving.');
      return;
    }

    setSaving(true);
    try {
      const hash = geohashForLocation([editLat, editLng]);
      const updated = {
        garageName: editGarageName.trim(),
        ownerName: editOwnerName.trim(),
        phone: editPhone.trim(),
        address: editAddress.trim(),
        location: { lat: editLat, lng: editLng, geohash: hash },
      };

      if (user?.uid) {
        await setDoc(doc(db, 'garages', user.uid), updated, { merge: true });

        // PROPAGATE TO ACTIVE TICKETS
        // When a mechanic updates their profile (name, phone, shop location),
        // we should update any active tickets so the customer sees the new info.
        try {
          const ticketsRef = collection(db, 'tickets');
          const q = query(
            ticketsRef,
            where('status', 'in', ['open', 'accepted', 'on_the_way'])
          );
          const activeTicketsSnap = await getDocs(q);

          if (!activeTicketsSnap.empty) {
            const batch = writeBatch(db);
            activeTicketsSnap.forEach((ticketDoc) => {
              batch.update(ticketDoc.ref, {
                garageName: updated.garageName,
                garagePhone: updated.phone,
                garageAddress: updated.address,
                garageLocation: updated.location, // The static shop location
              });
            });
            await batch.commit();
          }
        } catch (propError) {
          console.error("Error propagating profile to tickets:", propError);
          // We don't Alert here to avoid confusing the user; profile is saved.
        }
      }
      setGarageProfile({ ...garageProfile, ...updated, id: user?.uid || garageProfile?.id });
      setIsEditing(false);
      Alert.alert('Success', 'Profile updated successfully.');
    } catch (error) {
      console.error("Error updating profile:", error);
      Alert.alert('Error', error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        {isEditing ? (
          <>
            <Text style={styles.editTitle}>Edit Profile</Text>

            <TextInput
              style={styles.input}
              placeholder="Garage Name"
              placeholderTextColor="#94a3b8"
              value={editGarageName}
              onChangeText={setEditGarageName}
            />
            <TextInput
              style={styles.input}
              placeholder="Owner Full Name"
              placeholderTextColor="#94a3b8"
              value={editOwnerName}
              onChangeText={setEditOwnerName}
            />
            <TextInput
              style={styles.input}
              placeholder="Phone Number"
              placeholderTextColor="#94a3b8"
              keyboardType="phone-pad"
              value={editPhone}
              onChangeText={setEditPhone}
            />
            <TextInput
              style={styles.input}
              placeholder="Shop Location / Area"
              placeholderTextColor="#94a3b8"
              value={editAddress}
              onChangeText={setEditAddress}
            />

            <View style={styles.locationBox}>
              <Text style={styles.locationLabel}>Shop Location (coordinates)</Text>
              {editLat != null && editLng != null ? (
                <Text style={styles.locationCoords}>{editLat.toFixed(6)}, {editLng.toFixed(6)}</Text>
              ) : (
                <Text style={styles.locationCoords}>Not set</Text>
              )}
              <TouchableOpacity style={styles.gpsButton} onPress={updateGpsLocation} disabled={gpsLoading}>
                {gpsLoading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.gpsButtonText}>📍 Use Current GPS Location</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={styles.mapButton} onPress={() => setMapPickerVisible(true)}>
                <Text style={styles.mapButtonText}>🗺️ Pick on Map</Text>
              </TouchableOpacity>
              <Text style={styles.locationHint}>
                If your shop isn't where you are right now, tap the map and drop a pin on the actual address.
              </Text>
            </View>

            <View style={styles.editActions}>
              <TouchableOpacity style={[styles.actionButton, styles.saveButton]} onPress={saveChanges} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.actionButtonText}>Save Changes</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionButton, styles.cancelButton]} onPress={cancelEditing} disabled={saving}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            <Text style={styles.garageName}>{garageProfile?.garageName || 'Garage Owner'}</Text>

            {garageProfile?.shopPhotoUrl && (
              <Image source={{ uri: garageProfile.shopPhotoUrl }} style={styles.profileImage} />
            )}

            <Text style={styles.ownerName}>Owner: {garageProfile?.ownerName || 'N/A'}</Text>
            <Text style={styles.infoText}>Phone: {garageProfile?.phone || 'N/A'}</Text>
            <Text style={styles.infoText}>Address: {garageProfile?.address || 'N/A'}</Text>

            <TouchableOpacity style={styles.editButton} onPress={startEditing}>
              <Text style={styles.editButtonText}>✏️ Edit Profile</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      <LocationPickerModal
        visible={mapPickerVisible}
        initial={editLat != null && editLng != null ? { lat: editLat, lng: editLng } : null}
        onSelect={(lat, lng) => handleMapPick(lat, lng)}
        onClose={() => setMapPickerVisible(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#f4f6f9', flexGrow: 1, justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 24, alignItems: 'center' },
  profileImage: { width: 140, height: 140, borderRadius: 70, marginTop: 12, marginBottom: 12, borderWidth: 3, borderColor: '#1B365D' },
  garageName: { fontSize: 22, fontWeight: 'bold', color: '#1B365D', marginBottom: 4 },
  ownerName: { fontSize: 14, color: '#627d98', marginBottom: 16 },
  infoText: { fontSize: 14, color: '#334e68', marginBottom: 8 },
  logoutButton: { backgroundColor: '#dc2626', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 8, marginTop: 20 },
  logoutText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
  // Edit mode styles
  editTitle: { fontSize: 20, fontWeight: 'bold', color: '#1B365D', marginBottom: 16 },
  input: {
    backgroundColor: '#f8fafc', borderWidth: 0.5, borderColor: '#cbd5e1',
    padding: 12, borderRadius: 8, marginBottom: 12, color: '#1e293b',
    width: '100%', textAlign: 'left',
  },
  locationBox: {
    width: '100%', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8,
    padding: 12, marginBottom: 12, backgroundColor: '#f8fafc',
  },
  locationLabel: { fontSize: 13, color: '#627d98', marginBottom: 4 },
  locationCoords: { fontSize: 14, color: '#1e293b', fontWeight: '600', marginBottom: 8 },
  gpsButton: { backgroundColor: '#2563eb', paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  gpsButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  editActions: { flexDirection: 'row', gap: 8, width: '100%', marginTop: 4 },
  actionButton: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  saveButton: { backgroundColor: '#1B365D' },
  cancelButton: { backgroundColor: '#e2e8f0' },
  actionButtonText: { color: '#fff', fontWeight: 'bold' },
  cancelButtonText: { color: '#1e293b', fontWeight: 'bold' },
  editButton: { marginTop: 16, backgroundColor: '#e0f2fe', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8, width: '100%', alignItems: 'center' },
  editButtonText: { color: '#1B365D', fontWeight: 'bold', fontSize: 15 },
  locationHint: { fontSize: 11, color: '#627d98', marginTop: 8, lineHeight: 15 },
  mapButton: { backgroundColor: '#2563eb', paddingVertical: 10, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  mapButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
});
