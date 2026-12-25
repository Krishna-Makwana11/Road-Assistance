import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function GarageCard({ garage, onPress }) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <View style={styles.info}>
        <Text style={styles.name}>{garage.garageName}</Text>
        <Text style={styles.owner}>Owner: {garage.ownerName}</Text>
        <Text style={styles.address} numberOfLines={1}>{garage.address}</Text>

        <View style={styles.badgeRow}>
          <View style={styles.distanceBadge}>
            <Ionicons name="location-outline" size={14} color="#1E3A8A" />
            <Text style={styles.distanceText}>{garage.distance} km away</Text>
          </View>
          <View style={styles.onlineBadge}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>Online</Text>
          </View>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFF', padding: 16, borderRadius: 12, flexDirection: 'row', alignItems: 'center', marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  info: { flex: 1, marginRight: 12 },
  name: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
  owner: { fontSize: 13, color: '#64748B', marginTop: 2 },
  address: { fontSize: 13, color: '#475569', marginTop: 4 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 8 },
  distanceBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EFF6FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  distanceText: { fontSize: 12, color: '#1E3A8A', fontWeight: '600', marginLeft: 4 },
  onlineBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0FDF4', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#22C55E', marginRight: 4 },
  onlineText: { fontSize: 12, color: '#16A34A', fontWeight: '600' }
});
