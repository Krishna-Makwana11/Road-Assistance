import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Alert, Linking, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from '../../src/firebase/config';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';

export default function TicketDetailsScreen() {
  const { id } = useLocalSearchParams();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!id) return;

    // Listen to real-time changes on this specific ticket
    const ticketRef = doc(db, 'tickets', id);
    const unsubscribe = onSnapshot(ticketRef, (docSnap) => {
      if (docSnap.exists()) {
        setTicket({ id: docSnap.id, ...docSnap.data() });
      } else {
        Alert.alert('Error', 'Ticket not found.');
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
        if (!ticketDoc.exists()) {
          throw new Error("Ticket does not exist!");
        }

        const currentStatus = ticketDoc.data().status;
        if (currentStatus === 'cancelled') {
          throw new Error("Customer has cancelled this ticket.");
        }

        transaction.update(ticketRef, {
          status: newStatus,
          updatedAt: serverTimestamp(),
        });
      });
      Alert.alert('Success', `Status updated to ${newStatus}`);
    } catch (error) {
      Alert.alert('Update Failed', error.message);
    }
  };

  const callCustomer = () => {
    if (ticket?.customerPhone) {
      Linking.openURL(`tel:${ticket.customerPhone}`);
    } else {
      Alert.alert('Error', 'No customer phone number available.');
    }
  };

  const navigateToCustomer = () => {
    if (ticket?.customerLocation?.lat && ticket?.customerLocation?.lng) {
      const url = `https://www.google.com/maps/dir/?api=1&destination=${ticket.customerLocation.lat},${ticket.customerLocation.lng}`;
      Linking.openURL(url);
    } else {
      Alert.alert('Error', 'Customer location coordinates not found.');
    }
  };

  if (loading || !ticket) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#e74c3c" />
      </View>
    );
  }

  // Leaflet map HTML with customer pin
  const mapHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.7.1/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.7.1/dist/leaflet.js"></script>
        <style>
          body { margin: 0; padding: 0; }
          #map { width: 100%; height: 100vh; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          var map = L.map('map').setView([${ticket.customerLocation?.lat || 0}, ${ticket.customerLocation?.lng || 0}], 14);
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
          L.marker([${ticket.customerLocation?.lat || 0}, ${ticket.customerLocation?.lng || 0}]).addTo(map)
            .bindPopup('Customer Location')
            .openPopup();
        </script>
      </body>
    </html>
  `;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Map View */}
      <View style={styles.mapContainer}>
        <WebView originWhitelist={['*']} source={{ html: mapHtml }} style={styles.map} />
      </View>

      {/* Ticket Info Card */}
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.customerName}>{ticket.customerName || 'Customer'}</Text>
          <View style={[styles.badge, styles[ticket.status]]}>
            <Text style={styles.badgeText}>{ticket.status.toUpperCase()}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.callRow} onPress={callCustomer}>
          <Ionicons name="call" size={18} color="#2ecc71" />
          <Text style={styles.callText}>Call: {ticket.customerPhone || 'Not provided'}</Text>
        </TouchableOpacity>

        <Text style={styles.sectionHeader}>Service Request Details</Text>
        <Text style={styles.detailText}>• Issue: {ticket.issue}</Text>
        <Text style={styles.detailText}>• Vehicle: {ticket.vehicleType?.toUpperCase()}</Text>
        <Text style={styles.detailText}>• Service: {ticket.serviceType}</Text>

        {/* Action Buttons based on state */}
        <View style={styles.actionContainer}>
          {ticket.status === 'open' && (
            <View style={styles.buttonRow}>
              <TouchableOpacity style={[styles.btn, styles.btnAccept]} onPress={() => updateTicketStatus('accepted')}>
                <Text style={styles.btnText}>Accept</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnReject]} onPress={() => updateTicketStatus('rejected')}>
                <Text style={styles.btnText}>Reject</Text>
              </TouchableOpacity>
            </View>
          )}

          {ticket.status === 'accepted' && (
            <View style={styles.buttonCol}>
              <TouchableOpacity style={[styles.btn, styles.btnNavigate]} onPress={() => {
                navigateToCustomer();
                updateTicketStatus('on_the_way');
              }}>
                <Text style={styles.btnText}>Navigate & Mark "On the Way"</Text>
              </TouchableOpacity>
            </View>
          )}

          {ticket.status === 'on_the_way' && (
            <View style={styles.buttonCol}>
              <TouchableOpacity style={[styles.btn, styles.btnNavigate]} onPress={navigateToCustomer}>
                <Text style={styles.btnText}>Open in Google Maps</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnDone]} onPress={() => updateTicketStatus('done')}>
                <Text style={styles.btnText}>Mark as Done</Text>
              </TouchableOpacity>
            </View>
          )}

          {['done', 'cancelled', 'rejected'].includes(ticket.status) && (
            <Text style={styles.completedText}>This service request is completed or closed.</Text>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f5f6fa',
    flexGrow: 1,
  },
  mapContainer: {
    height: 250,
    width: '100%',
  },
  map: {
    flex: 1,
  },
  card: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    marginTop: -20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  customerName: {
    fontSize: 22,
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
  done: { backgroundColor: '#2ecc71' },
  cancelled: { backgroundColor: '#e74c3c' },
  rejected: { backgroundColor: '#718093' },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  callRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  callText: {
    fontSize: 16,
    color: '#2ecc71',
    fontWeight: '600',
    marginLeft: 6,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2f3640',
    marginTop: 10,
    marginBottom: 8,
  },
  detailText: {
    fontSize: 15,
    color: '#57606f',
    marginBottom: 6,
  },
  actionContainer: {
    marginTop: 24,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  buttonCol: {
    gap: 12,
  },
  btn: {
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnAccept: {
    backgroundColor: '#2ecc71',
    flex: 0.48,
  },
  btnReject: {
    backgroundColor: '#e74c3c',
    flex: 0.48,
  },
  btnNavigate: {
    backgroundColor: '#3498db',
    marginBottom: 8,
  },
  btnDone: {
    backgroundColor: '#2ecc71',
  },
  btnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  completedText: {
    textAlign: 'center',
    fontSize: 15,
    color: '#718093',
    fontStyle: 'italic',
    marginTop: 12,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
