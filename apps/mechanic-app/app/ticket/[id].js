import React, { useState, useEffect, useRef, useContext, useMemo } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Linking,
  TextInput,
} from 'react-native';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  addDoc, collection, doc, onSnapshot, orderBy, query, runTransaction, serverTimestamp, updateDoc,
} from 'firebase/firestore';
import { db } from '../../src/firebase/config';
import { WebView } from 'react-native-webview';
import { AuthContext } from '../../src/context/AuthContext';

export default function TicketDetailsScreen() {
  const { id } = useLocalSearchParams();
  const { user } = useContext(AuthContext);
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mechanicLocation, setMechanicLocation] = useState(null);
  const [tracking, setTracking] = useState(false);
  const [locError, setLocError] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const router = useRouter();

  const ticketIdRef = useRef(null);
  const watchSubRef = useRef(null);
  const messagesSubRef = useRef(null);

  // Listen to ticket updates live (customer location, status, etc.)
  useEffect(() => {
    if (!id) return;
    ticketIdRef.current = id;
    const ticketRef = doc(db, 'tickets', id);
    const unsubscribe = onSnapshot(ticketRef, (docSnap) => {
      if (docSnap.exists()) {
        setTicket({ id: docSnap.id, ...docSnap.data() });
      } else {
        router.back();
      }
      setLoading(false);
    }, (error) => {
      console.error("Error:", error);
      setLoading(false);
    });
    return unsubscribe;
  }, [id, router]);

  // Live tracking: watch mechanic's own location and write it to the ticket
  // so the customer side can track the mechanic approaching (two-way tracking).
  // NOTE: depends on the status string only — NOT the whole `ticket` object.
  // Writing to the ticket doc fires onSnapshot and would otherwise rebuild
  // `ticket`, re-subscribe this effect, and write again in an endless loop.
  const ticketStatus = ticket?.status;
  useEffect(() => {
    let mounted = true;
    let sub = null;
    const lastWrite = { lat: null, lng: null, ts: 0 };

    const run = async () => {
      const active = ticketStatus && !['done', 'cancelled', 'rejected'].includes(ticketStatus);
      if (!active) {
        if (sub) {
          if (typeof sub.remove === 'function') sub.remove();
          sub = null;
        }
        setTracking(false);
        return;
      }
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setLocError('Location permission not granted');
          return;
        }
        sub = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 5, timeInterval: 3000 },
          (loc) => {
            if (!mounted) return;
            const coords = {
              lat: loc.coords.latitude,
              lng: loc.coords.longitude,
              ts: Date.now(),
            };
            setMechanicLocation(coords);
            const ticketId = ticketIdRef.current;
            if (!ticketId) return;
            const now = Date.now();
            const moved = lastWrite.lat == null
              || Math.abs(loc.coords.latitude - lastWrite.lat) > 0.0001
              || Math.abs(loc.coords.longitude - lastWrite.lng) > 0.0001;
            const stale = now - lastWrite.ts > 60000;
            if (!moved && !stale) return;
            lastWrite.lat = loc.coords.latitude;
            lastWrite.lng = loc.coords.longitude;
            lastWrite.ts = now;
            updateDoc(doc(db, 'tickets', ticketId), {
              mechanicLocation: coords,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        );
        watchSubRef.current = sub;
        setTracking(true);
        setLocError(null);
      } catch (e) {
        setLocError(e.message);
      }
    };
    run();

    return () => {
      mounted = false;
      if (sub) {
        if (typeof sub.remove === 'function') sub.remove();
      }
    };
  }, [ticketStatus]);

  // Real-time chat: listen to messages on this ticket's subcollection.
  useEffect(() => {
    if (!id || !user) return;
    const messagesRef = collection(db, 'tickets', id, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() });
      });
      setMessages(list);
    }, (error) => {
      console.error("Error listening to messages:", error);
    });
    return unsubscribe;
  }, [id, user, db]);

  const sendMessage = async (text) => {
    if (!text || !text.trim() || !id || !user) return;
    setSending(true);
    try {
      await addDoc(collection(db, 'tickets', id, 'messages'), {
        text: text.trim(),
        senderId: user.uid,
        senderRole: 'mechanic',
        senderName: 'Mechanic',
        createdAt: serverTimestamp(),
      });
      setMessageText('');
    } catch (error) {
      console.error("Error sending message:", error);
      Alert.alert('Error', 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const customerLoc = ticket?.customerLocation;
  const mechLoc = mechanicLocation;

  const formatTime = (ts) => {
    try {
      const ms = ts && typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts?.seconds * 1000 || 0);
      return ms.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const hasCustomerLoc = Boolean(
    customerLoc && typeof customerLoc.lat === 'number' && typeof customerLoc.lng === 'number'
  );
  const hasMechanicLoc = Boolean(
    mechLoc && typeof mechLoc.lat === 'number' && typeof mechLoc.lng === 'number'
  );

  const openNavigation = () => {
    if (!hasCustomerLoc) {
      Alert.alert('No Location', 'Customer location is not available yet.');
      return;
    }
    const dest = `${ticket.customerLocation.lat},${ticket.customerLocation.lng}`;

    // Use the shop/garage location stored in the ticket (which gets updated when the mechanic updates their profile)
    // as the starting point origin. Falls back to live GPS if garage location isn't in the ticket.
    const garageLoc = ticket.garageLocation;
    const hasGarageLoc = garageLoc && typeof garageLoc.lat === 'number' && typeof garageLoc.lng === 'number';

    const url = hasGarageLoc
      ? `https://www.google.com/maps/dir/${garageLoc.lat},${garageLoc.lng}/${dest}/`
      : `https://www.google.com/maps/dir/?api=1&destination=${dest}`;

    Linking.openURL(url).catch(() => Alert.alert('Error', 'Unable to open navigation.'));
  };

  // Strip the country code (e.g. +91 / 91) so the dialer gets a local number.
  // Storing numbers with a country code is fine for display, but dialing
  // tel:+919876543210 fails — the call can't be sent with the prefix attached.
  const formatPhoneForCall = (phone) => {
    if (!phone) return '';
    const digits = phone.replace(/\D/g, '');
    // India country code: strip leading 91 when a full local number follows.
    if (digits.startsWith('91') && digits.length > 10) {
      return digits.slice(2);
    }
    return digits;
  };

  const callCustomer = () => {
    const phone = ticket?.customerPhone;
    if (!phone) return Alert.alert('No Phone', 'Customer phone not available.');
    const dialNumber = formatPhoneForCall(phone);
    if (!dialNumber) return Alert.alert('No Phone', 'Customer phone not available.');
    Linking.openURL(`tel:${dialNumber}`).catch(() => Alert.alert('Error', 'Unable to place call.'));
  };

  const updateStatus = async (newStatus) => {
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

  // Map source. Built from a throttled "center" so the WebView is NOT rebuilt
  // on every render: react-native-webview reloads when the `source` object
  // changes identity, which used to reload the map every few seconds while
  // location updates arrived (visible as constant refreshing/flickering).
  const [mapCenter, setMapCenter] = useState(null);
  useEffect(() => {
    const loc = ticket?.customerLocation;
    if (!loc || typeof loc.lat !== 'number' || typeof loc.lng !== 'number') {
      setMapCenter(null);
      return;
    }
    setMapCenter((prev) => {
      if (!prev) return { lat: loc.lat, lng: loc.lng };
      const R = 6371000;
      const dLat = ((loc.lat - prev.lat) * Math.PI) / 180;
      const dLng = ((loc.lng - prev.lng) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((prev.lat * Math.PI) / 180) *
          Math.cos((loc.lat * Math.PI) / 180) *
          Math.sin(dLng / 2) ** 2;
      const distance = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      // Ignore GPS jitter; only rebuild the map when the customer really moved.
      return distance > 20 ? { lat: loc.lat, lng: loc.lng } : prev;
    });
  }, [ticket?.customerLocation?.lat, ticket?.customerLocation?.lng]);

  const mapSrc = useMemo(() => {
    if (!mapCenter) {
      return `<html><body style="margin:0">Customer location not shared yet</body></html>`;
    }
    return `<html><body style="margin:0"><iframe width="100%" height="100%" src="https://maps.google.com/maps?q=${mapCenter.lat},${mapCenter.lng}&z=16&output=embed"></iframe></body></html>`;
  }, [mapCenter]);

  // Stable object identity so the WebView is not re-created/reloaded.
  const webViewSource = useMemo(() => ({ html: mapSrc }), [mapSrc]);

  if (loading || !ticket) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#1B365D" /></View>;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.mapContainer}>
        <WebView originWhitelist={['*']} source={webViewSource} style={styles.map} />
      </View>

      {hasCustomerLoc && (
        <View style={styles.locationBanner}>
          <Text style={styles.locationBannerLabel}>📍 Customer Live Location</Text>
          <Text style={styles.locationBannerCoords}>
            {customerLoc.lat.toFixed(5)}, {customerLoc.lng.toFixed(5)}
          </Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.customerName}>Customer: {ticket.customerName || 'N/A'}</Text>

        {ticket.customerPhone ? (
          <TouchableOpacity style={styles.callRow} onPress={callCustomer}>
            <Text style={styles.callText}>📞 Call {ticket.customerPhone}</Text>
          </TouchableOpacity>
        ) : null}

        <Text style={styles.detailText}>
          Status: <Text style={styles.statusValue}>{ticket.status?.toUpperCase() || 'OPEN'}</Text>
        </Text>
        <Text style={styles.detailText}>Issue: {ticket.issue || 'N/A'}</Text>
        <Text style={styles.detailText}>Service: {ticket.service || 'N/A'}</Text>
        <Text style={styles.detailText}>Vehicle: {ticket.vehicleType || ticket.vehicle || 'N/A'}</Text>

        {hasCustomerLoc ? (
          <Text style={styles.customerLocText}>
            Customer Location: {customerLoc.lat.toFixed(5)}, {customerLoc.lng.toFixed(5)}
          </Text>
        ) : (
          <Text style={styles.detailText}>Customer Location: Not shared yet</Text>
        )}

        <TouchableOpacity style={styles.navButton} onPress={openNavigation} disabled={!hasCustomerLoc}>
          <Text style={styles.navText}>
            {hasCustomerLoc ? '🧭 Navigate to Customer' : 'Waiting for customer location...'}
          </Text>
        </TouchableOpacity>

        {ticket.status === 'open' && (
          <View style={styles.row}>
            <TouchableOpacity style={[styles.btn, { backgroundColor: '#27ae60' }]} onPress={() => updateStatus('accepted')}>
              <Text style={styles.btnText}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btn, { backgroundColor: '#dc2626' }]} onPress={() => updateStatus('rejected')}>
              <Text style={styles.btnText}>Reject</Text>
            </TouchableOpacity>
          </View>
        )}
        {ticket.status === 'accepted' && (
          <TouchableOpacity style={styles.btnOnTheWay} onPress={() => updateStatus('on_the_way')}>
            <Text style={styles.btnText}>I'm On The Way</Text>
          </TouchableOpacity>
        )}
        {ticket.status === 'on_the_way' && (
          <TouchableOpacity style={styles.btnDone} onPress={() => updateStatus('done')}>
            <Text style={styles.btnText}>Mark as Done</Text>
          </TouchableOpacity>
        )}

        {/* Chat */}
        <View style={styles.chatCard}>
          <Text style={styles.chatTitle}>💬 Chat with Customer</Text>
          <View style={styles.chatList}>
            {messages.length === 0 ? (
              <Text style={styles.chatEmpty}>No messages yet. Say hello!</Text>
            ) : (
              messages.map((m) => {
                const isMe = m.senderId === user?.uid;
                return (
                  <View key={m.id} style={[styles.message, isMe && styles.messageMine]}>
                    <Text style={[styles.messageText, isMe && styles.messageTextMine]}>
                      {m.text}
                    </Text>
                    <Text style={[styles.messageMeta, isMe && styles.messageMetaMine]}>
                      {isMe ? 'You' : 'Customer'} · {formatTime(m.createdAt)}
                    </Text>
                  </View>
                );
              })
            )}
          </View>
          <View style={styles.chatInputRow}>
            <TextInput
              style={styles.chatInput}
              value={messageText}
              onChangeText={setMessageText}
              placeholder="Type a message..."
              placeholderTextColor="#94a3b8"
              onSubmitEditing={() => sendMessage(messageText)}
              editable={ticket && !['done', 'cancelled', 'rejected'].includes(ticket.status)}
            />
            <TouchableOpacity
              style={[styles.chatSend, sending && styles.chatSendDisabled]}
              onPress={() => sendMessage(messageText)}
              disabled={sending || !messageText.trim()}
            >
              <Text style={styles.chatSendText}>{sending ? 'Sending…' : 'Send'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: '#f4f6f9', flexGrow: 1 },
  mapContainer: { height: 240, width: '100%' },
  map: { flex: 1 },
  card: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, marginTop: -20, padding: 20 },
  customerName: { fontSize: 20, fontWeight: 'bold', color: '#1B365D', marginBottom: 10 },
  callRow: { backgroundColor: '#f8fafc', borderWidth: 0.5, borderColor: '#cbd5e1', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center', marginBottom: 12 },
  callText: { color: '#2563eb', fontWeight: 'bold', fontSize: 14 },
  detailText: { fontSize: 14, color: '#334e68', marginBottom: 8 },
  statusValue: { fontWeight: 'bold', color: '#2563eb' },
  customerLocText: { fontSize: 14, color: '#10b981', fontWeight: 'bold', marginBottom: 12 },
  trackBox: { backgroundColor: '#eef2f7', borderRadius: 10, padding: 12, marginTop: 12 },
  trackTitle: { fontSize: 13, fontWeight: 'bold', color: '#1B365D', marginBottom: 8 },
  locRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  locLabel: { fontSize: 13, color: '#627d98' },
  locCoords: { fontSize: 13, color: '#1e293b', fontWeight: '600' },
  trackingOn: { fontSize: 11, color: '#10b981', marginTop: 6 },
  trackingOff: { fontSize: 11, color: '#dc2626', marginTop: 6 },
  navButton: { backgroundColor: '#1B365D', paddingVertical: 14, borderRadius: 8, alignItems: 'center', marginTop: 12 },
  navText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  btn: { flex: 0.48, padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold' },
  btnOnTheWay: { backgroundColor: '#f59e0b', paddingVertical: 12, borderRadius: 8, alignItems: 'center', marginTop: 12 },
  btnDone: { backgroundColor: '#10b981', paddingVertical: 12, borderRadius: 8, alignItems: 'center', marginTop: 12 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  // Chat styles
  chatCard: { backgroundColor: '#f8fafc', borderRadius: 12, padding: 12, marginTop: 16 },
  chatTitle: { fontSize: 15, fontWeight: 'bold', color: '#1B365D', marginBottom: 10 },
  chatList: { maxHeight: 220, marginBottom: 10 },
  chatEmpty: { color: '#94a3b8', fontSize: 13, textAlign: 'center', marginTop: 20 },
  message: { marginBottom: 10, paddingHorizontal: 8 },
  messageMine: { alignItems: 'flex-end' },
  messageText: { fontSize: 14, color: '#1e293b', paddingVertical: 6, paddingHorizontal: 10, backgroundColor: '#fff', borderRadius: 10, borderWidth: 0.5, borderColor: '#e2e8f0', maxWidth: '80%', alignSelf: 'flex-start' },
  messageTextMine: { backgroundColor: '#1B365D', color: '#fff', alignSelf: 'flex-end' },
  messageMeta: { fontSize: 10, color: '#94a3b8', marginTop: 4, marginLeft: 6 },
  messageMetaMine: { fontSize: 10, color: '#cbd5e1', marginTop: 4, marginRight: 6, alignSelf: 'flex-end' },
  chatInputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  chatInput: { flex: 1, height: 40, borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, paddingHorizontal: 12, color: '#1e293b', backgroundColor: '#fff' },
  chatSend: { backgroundColor: '#1B365D', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  chatSendDisabled: { backgroundColor: '#94a3b8' },
  chatSendText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
});
