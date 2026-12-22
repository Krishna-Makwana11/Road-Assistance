import React, { useState, useEffect, useContext } from 'react';
import { StyleSheet, Text, View, FlatList, Switch, TouchableOpacity, ActivityIndicator } from 'react-native';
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
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => router.push(`/ticket/${item.id}`)}>
              <Text style={styles.customerName}>{item.customerName || 'Customer'}</Text>
              <Text style={styles.issueText}>{item.issue}</Text>
            </TouchableOpacity>
          )}
          keyExtractor={(item) => item.id}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f9', padding: 12 },
  toggleContainer: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff', borderRadius: 12 },
  toggleLabel: { fontSize: 14, fontWeight: 'bold', color: '#1B365D' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginTop: 12 },
  customerName: { fontSize: 16, fontWeight: 'bold', color: '#1B365D' },
  issueText: { fontSize: 13, color: '#334e68', marginTop: 4 }
});
