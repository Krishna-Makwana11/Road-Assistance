import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Alert, Linking, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from '../../src/firebase/config';
import { WebView } from 'react-native-webview';

export default function TicketDetailsScreen() {
  const { id } = useLocalSearchParams();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!id) return;
    const ticketRef = doc(db, 'tickets', id);
    const unsubscribe = onSnapshot(ticketRef, (docSnap) => {
      if (docSnap.exists()) {
        setTicket({ id: docSnap.id, ...docSnap.data() });
      } else {
        router.back();
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [id]);

  const updateTicketStatus = async (newStatus) => {
    try {
      const ticketRef = doc(db, 'tickets', id);
      await runTransaction(db, async (transaction) => {
        const ticketDoc = await transaction.get(ticketRef);
        if (!ticketDoc.exists()) throw new Error("Ticket does not exist!");
        transaction.update(ticketRef, { status: newStatus, updatedAt: serverTimestamp() });
      });
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  if (loading || !ticket) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#1B365D" /></View>;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.mapContainer}>
        <WebView
          originWhitelist={['*']}
          source={{ html: `<html><body style="margin:0"><iframe width="100%" height="100%" src="https://maps.google.com/maps?q=${ticket.customerLocation?.lat || 0},${ticket.customerLocation?.lng || 0}&z=15&output=embed"></iframe></body></html>` }}
          style={styles.map}
        />
      </View>
      <View style={styles.card}>
        <Text style={styles.customerName}>{ticket.customerName || 'Customer'}</Text>
        <Text style={styles.detailText}>Issue: {ticket.issue}</Text>
        <Text style={styles.detailText}>Vehicle: {ticket.vehicleType?.toUpperCase()}</Text>

        {ticket.status === 'open' && (
          <View style={styles.row}>
            <TouchableOpacity style={[styles.btn, { backgroundColor: '#27ae60' }]} onPress={() => updateTicketStatus('accepted')}>
              <Text style={styles.btnText}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btn, { backgroundColor: '#dc2626' }]} onPress={() => updateTicketStatus('rejected')}>
              <Text style={styles.btnText}>Reject</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: '#f4f6f9', flexGrow: 1 },
  mapContainer: { height: 220, width: '100%' },
  map: { flex: 1 },
  card: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, marginTop: -20, padding: 20 },
  customerName: { fontSize: 20, fontWeight: 'bold', color: '#1B365D', marginBottom: 10 },
  detailText: { fontSize: 14, color: '#334e68', marginBottom: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  btn: { flex: 0.48, padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});
