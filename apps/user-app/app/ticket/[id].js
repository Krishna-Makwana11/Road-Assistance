import React, { useState, useEffect, useContext, useRef } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ActivityIndicator, Alert, ScrollView, KeyboardAvoidingView, Platform, Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, onSnapshot, collection, addDoc, query, orderBy, serverTimestamp, getDoc } from 'firebase/firestore';
import { db } from '../../src/firebase/config';
import { AuthContext } from '../../src/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import LeafletMap from '../../src/components/LeafletMap';

export default function TicketStatusScreen() {
  const { id } = useLocalSearchParams();
  const { user } = useContext(AuthContext);
  const [ticket, setTicket] = useState(null);
  const [garageDetails, setGarageDetails] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const scrollViewRef = useRef();

  useEffect(() => {
    if (!id) return;

    const unsubscribeTicket = onSnapshot(doc(db, 'tickets', id), async (docSnap) => {
      if (docSnap.exists()) {
        const ticketData = { id: docSnap.id, ...docSnap.data() };
        setTicket(ticketData);

        if (ticketData.garageId && ticketData.garageId !== 'general') {
          try {
            const garageDoc = await getDoc(doc(db, 'garages', ticketData.garageId));
            if (garageDoc.exists()) {
              setGarageDetails(garageDoc.data());
            }
          } catch (e) { console.error(e); }
        }
      }
      setLoading(false);
    });

    const q = query(collection(db, 'tickets', id, 'messages'), orderBy('createdAt', 'asc'));
    const unsubscribeMessages = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs);
    });

    return () => {
      unsubscribeTicket();
      unsubscribeMessages();
    };
  }, [id]);

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;
    const msg = inputText;
    setInputText('');
    try {
      await addDoc(collection(db, 'tickets', id, 'messages'), {
        text: msg,
        senderId: user?.uid || 'user',
        senderRole: 'customer',
        createdAt: serverTimestamp()
      });
    } catch (err) { console.error(err); }
  };

  const handleCall = () => {
    const phone = garageDetails?.phone || ticket?.mechanicPhone;
    if (phone) {
      Linking.openURL(`tel:${phone}`);
    } else {
      Alert.alert('Notice', 'Phone number not available yet.');
    }
  };

  const handleNavigate = () => {
    const mechLoc = ticket?.mechanicLocation || garageDetails?.location;
    if (mechLoc?.lat && mechLoc?.lng) {
      const url = `https://www.google.com/maps/dir/?api=1&destination=${mechLoc.lat},${mechLoc.lng}&travelmode=driving`;
      Linking.openURL(url).catch(() => Alert.alert('Error', 'Could not open Google Maps'));
    } else {
      Alert.alert('Wait', 'Mechanic location not updated yet.');
    }
  };

  // Haversine formula to calculate distance in KM and estimated time in mins
  const calculateDistanceAndTime = (lat1, lon1, lat2, lon2) => {
    if (!lat1 || !lon1 || !lat2 || !lon2) return { distance: '0.0', time: '0' };
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c; // Distance in km
    const avgSpeedKmH = 25; // assumed average city speed
    const timeMins = Math.round((distance / avgSpeedKmH) * 60);
    return {
      distance: distance.toFixed(1),
      time: Math.max(timeMins, 2) // minimum 2 mins
    };
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#1E3A8A" /></View>;
  if (!ticket) return <View style={styles.center}><Text>Ticket not found</Text></View>;

  const userLoc = ticket.customerLocation || { lat: 22.7196, lng: 75.8577 };
  const mechLoc = ticket.mechanicLocation || garageDetails?.location || null;
  const mapGarages = mechLoc ? [{ id: 'mech', garageName: garageDetails?.garageName || 'Mechanic', location: mechLoc }] : [];
  const isClosed = ['done', 'cancelled', 'rejected'].includes(ticket.status?.toLowerCase());

  // Calculate live ETA if mechanic location exists
  const stats = mechLoc ? calculateDistanceAndTime(userLoc.lat, userLoc.lng, mechLoc.lat, mechLoc.lng) : null;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container} keyboardVerticalOffset={90}>
      <ScrollView ref={scrollViewRef} onContentSizeChange={() => scrollViewRef.current.scrollToEnd({ animated: true })}>

        {/* Swiggy Style Live Status Banner */}
        <View style={styles.swiggyBanner}>
          <Text style={styles.swiggyTitle}>
            {ticket.status === 'open' ? 'Finding Nearby Mechanic...' :
             ticket.status === 'accepted' ? 'Mechanic Accepted Your Request' :
             ticket.status === 'on_the_way' ? 'Mechanic is on the way' :
             ticket.status === 'done' ? 'Service Completed Successfully' : 'Request Closed'}
          </Text>
          {stats && ticket.status === 'on_the_way' && (
            <View style={styles.etaBox}>
              <Text style={styles.etaText}>{stats.time} mins</Text>
              <Text style={styles.etaSubText}>•  {stats.distance} km away</Text>
            </View>
          )}
        </View>

        {/* 1. Map */}
        <View style={styles.mapContainer}>
          <LeafletMap userLocation={userLoc} garages={mapGarages} />
        </View>

        {/* 2. Main Content Card */}
        <View style={styles.contentCard}>
          <Text style={styles.mechanicName}>{garageDetails?.garageName || ticket.garageName || 'Searching...'}</Text>

          {/* Call Button */}
          <TouchableOpacity style={styles.callButton} onPress={handleCall}>
            <Ionicons name="call" size={16} color="#1E3A8A" />
            <Text style={styles.callButtonText}>Call Mechanic ({garageDetails?.phone || 'N/A'})</Text>
          </TouchableOpacity>

          {/* Navigation Button */}
          {ticket.status !== 'open' && (
            <TouchableOpacity style={styles.navLargeButton} onPress={handleNavigate}>
               <Ionicons name="compass" size={18} color="#FFF" style={{marginRight: 8}} />
               <Text style={styles.navLargeButtonText}>Navigate to Mechanic</Text>
            </TouchableOpacity>
          )}

          <View style={styles.divider} />

          {/* Details Section */}
          <View style={styles.detailsRow}><Text style={styles.detailLabel}>Status:</Text><Text style={[styles.detailValue, {color: '#1E3A8A', fontWeight: 'bold'}]}>{ticket.status?.toUpperCase()}</Text></View>
          <View style={styles.detailsRow}><Text style={styles.detailLabel}>Issue:</Text><Text style={styles.detailValue}>{ticket.issue}</Text></View>
          <View style={styles.detailsRow}><Text style={styles.detailLabel}>Vehicle:</Text><Text style={styles.detailValue}>{ticket.vehicleType?.toUpperCase()}</Text></View>

          <View style={styles.locationRow}>
            <Text style={styles.detailLabel}>Your location:</Text>
            <Text style={styles.coordsText}>{userLoc.lat.toFixed(5)}, {userLoc.lng.toFixed(5)}</Text>
          </View>
          <Text style={styles.liveSharingText}>↻ Your location is being shared live</Text>
        </View>

        {/* 3. Chat */}
        <View style={styles.chatCard}>
           <View style={styles.chatHeader}>
            <Ionicons name="chatbubble-ellipses-outline" size={18} color="#1E3A8A" />
            <Text style={styles.chatTitle}>Chat with Mechanic</Text>
          </View>

          <View style={styles.messagesContainer}>
            {messages.map((m) => {
              const isMe = m.senderRole === 'customer';
              return (
                <View key={m.id} style={[styles.messageWrapper, isMe ? styles.myMsgWrapper : styles.otherMsgWrapper]}>
                  <View style={[styles.bubble, isMe ? styles.myBubble : styles.otherBubble]}>
                    <Text style={[styles.msgText, isMe ? styles.myMsgText : styles.otherMsgText]}>{m.text}</Text>
                  </View>
                  <Text style={styles.msgTime}>{isMe ? 'You' : 'Mechanic'} • {m.createdAt?.toDate ? m.createdAt.toDate().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) : 'Now'}</Text>
                </View>
              );
            })}
          </View>

          {!isClosed ? (
            <View style={styles.inputContainer}>
              <TextInput style={styles.input} placeholder="Type a message..." value={inputText} onChangeText={setInputText} />
              <TouchableOpacity style={styles.sendButton} onPress={handleSendMessage}>
                <Text style={styles.sendButtonText}>Send</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.closedText}>This request is closed</Text>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F2F5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  swiggyBanner: { backgroundColor: '#16A34A', padding: 14, alignItems: 'center' },
  swiggyTitle: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  etaBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginTop: 6 },
  etaText: { color: '#FFF', fontSize: 14, fontWeight: 'bold' },
  etaSubText: { color: '#FFF', fontSize: 13, marginLeft: 6 },
  mapContainer: { height: 210, backgroundColor: '#E2E8F0' },
  contentCard: { backgroundColor: '#FFF', marginTop: -15, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, shadowColor: '#000', shadowOpacity: 0.1, elevation: 4 },
  mechanicName: { fontSize: 20, fontWeight: 'bold', color: '#1E293B', marginBottom: 12 },
  callButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F0F4FF', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#D1D9F0', marginBottom: 10 },
  callButtonText: { marginLeft: 8, fontSize: 14, color: '#1E3A8A', fontWeight: 'bold' },
  navLargeButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#1E3A8A', padding: 12, borderRadius: 10, marginBottom: 8, elevation: 2 },
  navLargeButtonText: { color: '#FFF', fontSize: 15, fontWeight: 'bold' },
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 14 },
  detailsRow: { flexDirection: 'row', marginBottom: 6 },
  detailLabel: { fontSize: 13, color: '#64748B', width: 100, fontWeight: '500' },
  detailValue: { fontSize: 13, color: '#1E293B', flex: 1, fontWeight: '600' },
  locationRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, alignItems: 'center' },
  coordsText: { fontSize: 13, fontWeight: 'bold', color: '#1E293B' },
  liveSharingText: { color: '#10B981', marginTop: 4, fontSize: 12, fontWeight: '500' },
  chatCard: { backgroundColor: '#FFF', margin: 12, borderRadius: 16, padding: 14, elevation: 2, borderWidth: 1, borderColor: '#E2E8F0' },
  chatHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  chatTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B', marginLeft: 8 },
  messagesContainer: { marginBottom: 10 },
  messageWrapper: { marginBottom: 10 },
  myMsgWrapper: { alignItems: 'flex-end' },
  otherMsgWrapper: { alignItems: 'flex-start' },
  bubble: { padding: 10, borderRadius: 12, maxWidth: '85%' },
  myBubble: { backgroundColor: '#1E3A8A' },
  otherBubble: { backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0' },
  msgText: { fontSize: 14 },
  myMsgText: { color: '#FFF' },
  otherMsgText: { color: '#1E293B' },
  msgTime: { fontSize: 10, color: '#94A3B8', marginTop: 3 },
  inputContainer: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14 },
  sendButton: { backgroundColor: '#1E3A8A', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, justifyContent: 'center' },
  sendButtonText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
  closedText: { textAlign: 'center', color: '#94A3B8', fontStyle: 'italic', fontSize: 13 }
});
