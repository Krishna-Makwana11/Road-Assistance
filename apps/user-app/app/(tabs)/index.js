import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { getCurrentLocation } from '../../src/services/locationService';
import { getNearbyGarages } from '../../src/services/garageService';
import GarageCard from '../../src/components/GarageCard';
import { SERVICE_TYPES } from '../../src/constants';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function HomeScreen() {
  const [garages, setGarages] = useState([]);
  const [selectedService, setSelectedService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const loadData = async () => {
    setLoading(true);
    const coords = await getCurrentLocation();
    if (coords) {
      const nearby = await getNearbyGarages(coords.lat, coords.lng, 10, selectedService);
      setGarages(nearby);
    }
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    loadData();
  }, [selectedService]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1E3A8A" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 24 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Road Assist</Text>
        <Text style={styles.subtitle}>Nearby Garages within 10 km</Text>
      </View>

      {/* Filter Chips */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, marginTop: 16 }}>
          <TouchableOpacity
            style={[styles.filterChip, !selectedService && styles.activeFilterChip]}
            onPress={() => setSelectedService(null)}
          >
            <Text style={[styles.filterText, !selectedService && styles.activeFilterText]}>All</Text>
          </TouchableOpacity>
          {SERVICE_TYPES.map((s) => (
            <TouchableOpacity
              key={s.id}
              style={[styles.filterChip, selectedService === s.id && styles.activeFilterChip]}
              onPress={() => setSelectedService(selectedService === s.id ? null : s.id)}
            >
              <Text style={[styles.filterText, selectedService === s.id && styles.activeFilterText]}>{s.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.listContainer}>
        <Text style={styles.sectionTitle}>Available Garages ({garages.length})</Text>
        {garages.map((garage) => (
          <GarageCard
            key={garage.id}
            garage={garage}
            onPress={() => router.push(`/garage/${garage.id}`)}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' },
  header: { padding: 16, paddingTop: 40, backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1E3A8A' },
  subtitle: { fontSize: 14, color: '#64748B', marginTop: 4 },
  filterContainer: { marginBottom: 16 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#FFF', borderRadius: 20, borderWidth: 1, borderColor: '#CBD5E1' },
  activeFilterChip: { backgroundColor: '#1E3A8A', borderColor: '#1E3A8A' },
  filterText: { color: '#334155', fontSize: 13, fontWeight: '600' },
  activeFilterText: { color: '#FFF' },
  listContainer: { paddingHorizontal: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B', marginBottom: 12 }
});
