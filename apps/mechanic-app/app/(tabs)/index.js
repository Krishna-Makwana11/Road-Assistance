import React, { useState, useEffect, useContext } from 'react';
import { StyleSheet, Text, View, FlatList, Switch, TouchableOpacity, ActivityIndicator, AppState } from 'react-native';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../src/firebase/config';
import { AuthContext } from '../../src/context/AuthContext';
import { useRouter } from 'expo-router';

export default function LiveTicketsScreen() {
  const { user, garageProfile } = useContext(AuthContext);
  const [isOnline, setIsOnline] = useState(garageProfile?.isOnline || false);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const [appState, setAppState] = useState(AppState.currentState);

  // Update online status when app goes to background/active
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      setAppState(nextState);
      // When app goes to background or terminated, mark offline
      if (nextState === 'background' || nextState === 'inactive') {
        setIsOnline(false);
        try {
          if (user) {
            const garageRef = doc(db, 'garages', user.uid);
            updateDoc(garageRef, { isOnline: false });
          }
        } catch (error) {
          console.error("Error updating offline status:", error);
        }
      }
      // When app returns to foreground
      if (nextState === 'active') {
        // Option: we could auto-set online here, but usually it's better
        // to let the user choose to stay online.
      }
    });
    return () => {
      subscription.remove();
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'tickets'), where('garageId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() });
      });
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setTickets(list);
      setLoading(false);
    }, (error) => {
      console.error("Error:", error);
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
      console.error(error);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.toggleContainer}>
        <Text style={styles.toggleLabel}>Status: {isOnline ? 'Online' : 'Offline'}</Text>
        <Switch value={isOnline} onValueChange={toggleOnlineStatus} />
      </View>
      {loading ? (
        <ActivityIndicator size="large" />
      ) : (
        <FlatList
          data={tickets.filter(t => !['done', 'cancelled', 'rejected'].includes(t.status))}
          renderItem={({ item }) => {
            const hasLoc = item.customerLocation && typeof item.customerLocation.lat === 'number';
            return (
              <TouchableOpacity style={styles.card} onPress={() => router.push(`/ticket/${item.id}`)}>
                <Text style={styles.customerName}>Customer: {item.customerName || 'N/A'}</Text>
                {item.customerPhone ? <Text style={styles.infoText}>Phone: {item.customerPhone}</Text> : null}
                <Text style={styles.statusText}>Status: <Text style={styles.statusValue}>{item.status?.toUpperCase() || 'OPEN'}</Text></Text>
                <Text style={styles.infoText}>Issue: {item.issue || 'N/A'}</Text>
                <Text style={styles.infoText}>Service: {item.service || 'N/A'}</Text>
                <Text style={styles.locationText}>
                  Customer Location: {hasLoc ? `${item.customerLocation.lat.toFixed(4)}, ${item.customerLocation.lng.toFixed(4)}` : 'Not shared yet'}
                </Text>
              </TouchableOpacity>
            );
          }}
          keyExtractor={(item) => item.id}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f9', padding: 12 },
  toggleContainer: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff', borderRadius: 12, alignItems: 'center' },
  toggleLabel: { fontSize: 14, fontWeight: 'bold', color: '#1B365D' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginTop: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  customerName: { fontSize: 16, fontWeight: 'bold', color: '#1B365D', marginBottom: 6 },
  infoText: { fontSize: 13, color: '#334e68', marginBottom: 4 },
  statusText: { fontSize: 13, color: '#627d98', marginBottom: 4 },
  statusValue: { fontWeight: 'bold', color: '#2563eb' },
  locationText: { fontSize: 12, color: '#10b981', marginTop: 4, fontWeight: '600' }
});
