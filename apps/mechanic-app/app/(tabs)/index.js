import React, { useState, useEffect, useContext } from 'react';
import { StyleSheet, Text, View, FlatList, Switch, TouchableOpacity, ActivityIndicator } from 'react-native';
import { collection, query, where, onSnapshot, doc, updateDate, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../src/firebase/config';
import { AuthContext } from '../../src/context/AuthContext';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function LiveTicketsScreen() {
  const { user, garageProfile } = useContext(AuthContext);
  const [isOnline, setIsOnline] = useState(garageProfile?.isOnline || false);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!user) return;

    // Listen to live tickets assigned to this garage
    const q = query(
      collection(db, 'tickets'),
      where('garageId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() });
      });
      // Sort client-side by createdAt descending
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setTickets(list);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching tickets:", error);
      setLoading(false);
    });

    return unsubscribe;
  }, [user]);

  const toggleOnlineStatus = async (value) => {
    setIsOnline(value);
    try {
      const garageRef = doc(db, 'garages', user.uid);
      await updateDoc(garageRef, { isOnline: value });
    } catch (error) {
      console.error("Error updating online status:", error);
    }
  };

  const renderTicket = ({ item }) => {
    const isCompletedOrRejected = ['done', 'cancelled', 'rejected'].includes(item.status);
    if (isCompletedOrRejected) return null; // Only show active tickets on home screen

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => router.push(`/ticket/${item.id}`)}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.customerName}>{item.customerName || 'Customer'}</Text>
          <View style={[styles.badge, styles[item.status]]}>
            <Text style={styles.badgeText}>{item.status.toUpperCase()}</Text>
          </View>
        </View>

        <Text style={styles.issueText} numberOfLines={2}>Problem: {item.issue}</Text>
        <Text style={styles.vehicleText}>Vehicle: {item.vehicleType?.toUpperCase()} • Service: {item.serviceType}</Text>

        <View style={styles.cardFooter}>
          <Text style={styles.tapToView}>Tap to manage ticket &rarr;</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Online/Offline Toggle Header */}
      <View style={styles.toggleContainer}>
        <View style={styles.toggleRow}>
          <Ionicons name={isOnline ? "radio-button-on" : "radio-button-off"} size={22} color={isOnline ? "#2ecc71" : "#e74c3c"} />
          <Text style={styles.toggleLabel}>Status: {isOnline ? 'Online (Receiving Requests)' : 'Offline'}</Text>
        </View>
        <Switch
          value={isOnline}
          onValueChange={toggleOnlineStatus}
          trackColor={{ false: '#bdc3c7', true: '#2ecc71' }}
          thumbColor="#fff"
        />
      </View>

      {/* Tickets List */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#e74c3c" />
        </View>
      ) : tickets.filter(t => !['done', 'cancelled', 'rejected'].includes(t.status)).length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="car-outline" size={64} color="#bdc3c7" />
          <Text style={styles.noTicketsText}>No active service requests right now.</Text>
          <Text style={styles.noTicketsSubText}>Toggle online to start receiving customer tickets.</Text>
        </View>
      ) : (
        <FlatList
          data={tickets}
          renderItem={renderTicket}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    padding: 16,
    margin: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#2f3640',
    marginLeft: 8,
  },
  listContainer: {
    paddingHorizontal: 12,
    paddingBottom: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  customerName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e272e',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  open: { backgroundColor: '#f39c12' },
  accepted: { backgroundColor: '#3498db' },
  on_the_way: { backgroundColor: '#9b59b6' },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  issueText: {
    fontSize: 15,
    color: '#2f3640',
    marginBottom: 6,
  },
  vehicleText: {
    fontSize: 13,
    color: '#718093',
    marginBottom: 12,
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: '#f1f2f6',
    paddingTop: 8,
    alignItems: 'flex-end',
  },
  tapToView: {
    fontSize: 13,
    color: '#e74c3c',
    fontWeight: '600',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  noTicketsText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#718093',
    marginTop: 12,
  },
  noTicketsSubText: {
    fontSize: 13,
    color: '#a4b0be',
    textAlign: 'center',
    marginTop: 4,
  },
});
