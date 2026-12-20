import React, { useState, useEffect, useContext } from 'react';
import { StyleSheet, Text, View, FlatList, Switch, TouchableOpacity, ActivityIndicator } from 'react-native';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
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

    const q = query(
      collection(db, 'tickets'),
      where('garageId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() });
      });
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
    if (isCompletedOrRejected) return null;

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
          <Text style={styles.tapToView}>Review & respond &rarr;</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.toggleContainer}>
        <View style={styles.toggleRow}>
          <Ionicons name={isOnline ? "radio-button-on" : "radio-button-off"} size={22} color={isOnline ? "#27ae60" : "#dc2626"} />
          <Text style={styles.toggleLabel}>Status: {isOnline ? 'Online (Receiving Requests)' : 'Offline'}</Text>
        </View>
        <Switch
          value={isOnline}
          onValueChange={toggleOnlineStatus}
          trackColor={{ false: '#cbd5e1', true: '#27ae60' }}
          thumbColor="#fff"
        />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#1B365D" />
        </View>
      ) : tickets.filter(t => !['done', 'cancelled', 'rejected'].includes(t.status)).length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="car-outline" size={64} color="#94a3b8" />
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
    backgroundColor: '#f4f6f9',
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    padding: 16,
    margin: 12,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: '#d9e2ec',
    shadowColor: '#1B365D',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1B365D',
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
    borderWidth: 0.5,
    borderColor: '#d9e2ec',
    shadowColor: '#1B365D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  customerName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1B365D',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  open: { backgroundColor: '#fef3c7' },
  accepted: { backgroundColor: '#e0f2fe' },
  on_the_way: { backgroundColor: '#fae8ff' },
  badgeText: {
    color: '#1B365D',
    fontSize: 10,
    fontWeight: 'bold',
  },
  issueText: {
    fontSize: 14,
    color: '#334e68',
    marginBottom: 6,
  },
  vehicleText: {
    fontSize: 12,
    color: '#627d98',
    marginBottom: 12,
  },
  cardFooter: {
    borderTopWidth: 0.5,
    borderTopColor: '#f0f4f8',
    paddingTop: 8,
    alignItems: 'flex-end',
  },
  tapToView: {
    fontSize: 13,
    color: '#2563eb',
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
    color: '#334e68',
    marginTop: 12,
  },
  noTicketsSubText: {
    fontSize: 13,
    color: '#627d98',
    textAlign: 'center',
    marginTop: 4,
  },
});
