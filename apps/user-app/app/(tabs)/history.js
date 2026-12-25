import React, { useState, useEffect, useContext } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { AuthContext } from '../../src/context/AuthContext';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../src/firebase/config';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function HistoryScreen() {
  const { user } = useContext(AuthContext);
  const [closedTickets, setClosedTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const fetchClosed = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const snap = await getDocs(collection(db, 'tickets'));
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));

      const closed = list.filter(t => {
        const isMine = t.userId === user.uid || t.userId === 'anonymous';
        const isClosed = ['done', 'cancelled', 'rejected'].includes(t.status?.toLowerCase());
        return isMine && isClosed;
      });

      // Sort by newest first
      closed.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

      setClosedTickets(closed);
    } catch (error) {
      console.error("Error fetching history:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchClosed(); }, [user]);

  return (
    <View style={styles.container}>
      <FlatList
        data={closedTickets}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchClosed} />}
        ListEmptyComponent={<Text style={styles.emptyText}>No past history records found.</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => router.push(`/ticket/${item.id}`)}>
            <View style={styles.headerRow}>
              <Text style={styles.serviceText}>{item.serviceType?.toUpperCase()}</Text>
              <View style={[styles.badge, { backgroundColor: item.status === 'done' ? '#22C55E' : '#EF4444' }]}>
                <Text style={styles.badgeText}>{item.status?.toUpperCase()}</Text>
              </View>
            </View>
            <Text style={styles.issueText}>{item.issue}</Text>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" style={styles.arrow} />
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 16 },
  emptyText: { textAlign: 'center', marginTop: 40, color: '#64748B', fontSize: 16 },
  card: { backgroundColor: '#FFF', padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0', position: 'relative' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  serviceText: { fontSize: 15, fontWeight: 'bold', color: '#1E293B' },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeText: { color: '#FFF', fontSize: 11, fontWeight: 'bold' },
  issueText: { fontSize: 14, color: '#475569', marginTop: 8, paddingRight: 20 },
  arrow: { position: 'absolute', right: 12, top: '50%', marginTop: -9 }
});
