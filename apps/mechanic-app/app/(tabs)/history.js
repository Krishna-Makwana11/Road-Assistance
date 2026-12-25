import React, { useState, useEffect, useContext } from 'react';
import { StyleSheet, Text, View, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../src/firebase/config';
import { AuthContext } from '../../src/context/AuthContext';
import { useRouter } from 'expo-router';

export default function HistoryScreen() {
  const { user } = useContext(AuthContext);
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
      setTickets(list.filter(t => ['done', 'cancelled', 'rejected'].includes(t.status)));
      setLoading(false);
    }, (error) => {
      console.error("Error:", error);
      setLoading(false);
    });
    return unsubscribe;
  }, [user]);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {tickets.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No past tickets</Text>
        </View>
      ) : (
        <FlatList
          data={tickets}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => router.push(`/ticket/${item.id}`)}>
              <Text style={styles.customerName}>{item.customerName || 'Customer'}</Text>
              <Text style={styles.issueText}>{item.issue}</Text>
              <Text style={styles.statusText}>Status: {item.status}</Text>
            </TouchableOpacity>
          )}
          keyExtractor={(item) => item.id}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f6f9',
    paddingTop: 20,
    paddingBottom: 12,
  },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginTop: 12 },
  customerName: { fontSize: 16, fontWeight: 'bold', color: '#1B365D' },
  issueText: { fontSize: 13, color: '#334e68', marginTop: 4 },
  statusText: { fontSize: 12, color: '#627d98', marginTop: 4 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 16, color: '#627d98' }
});
