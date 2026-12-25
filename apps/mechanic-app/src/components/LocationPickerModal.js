import React, { useEffect, useState } from 'react';
import {
  Modal, StyleSheet, Text, View, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { WebView } from 'react-native-webview';

/**
 * Tap-a-map location picker.
 * Uses OpenStreetMap + Leaflet inside a WebView (no API key, no native modules).
 * Tapping the map updates a marker and sends {lat, lng} back to the app via onSelect.
 */
export default function LocationPickerModal({ visible, initial, onSelect, onClose }) {
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(initial || null);

  useEffect(() => {
    if (visible) {
      if (initial && typeof initial.lat === 'number') {
        setSelected(initial);
      } else {
        setSelected(null);
      }
      setLoading(true);
    }
  }, [visible, initial]);

  const mapHtml = (lat, lng) => `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body { margin: 0; padding: 0; height: 100%; width: 100%; }
    #map { height: 100%; width: 100%; }
    .leaflet-control-attribution { font-size: 8px !important; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"><\/script>
  <script>
    var map = L.map('map').setView([${lat}, ${lng}], 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: 'OSM'
    }).addTo(map);

    var marker = L.marker([${lat}, ${lng}], { draggable: true }).addTo(map);

    function updatePos(lat, lng) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        lat: lat,
        lng: lng
      }));
    }

    map.on('click', function (e) {
      marker.setLatLng(e.latlng);
      updatePos(e.latlng.lat, e.latlng.lng);
    });

    marker.on('dragend', function (e) {
      var pos = marker.getLatLng();
      updatePos(pos.lat, pos.lng);
    });
  <\/script>
</body>
</html>`;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>📍 Pick Shop Location</Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.mapWrap}>
          <WebView
            source={{ html: mapHtml(
              selected ? selected.lat : 28.6139,
              selected ? selected.lng : 77.2090
            ) }}
            onMessage={(e) => {
              try {
                const data = JSON.parse(e.nativeEvent.data);
                if (typeof data.lat === 'number' && typeof data.lng === 'number') {
                  setSelected(data);
                }
              } catch (err) {}
            }}
            onLoadEnd={() => setLoading(false)}
            originWhitelist={['*']}
            javaScriptEnabled
            scrollEnabled={false}
          />
          {loading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator color="#1B365D" />
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {selected
              ? `Selected: ${selected.lat.toFixed(5)}, ${selected.lng.toFixed(5)}`
              : 'Tap the map to set the shop location'}
          </Text>
          <TouchableOpacity
            style={[styles.confirmButton, !selected && { opacity: 0.5 }]}
            onPress={() => {
              if (selected) {
                onSelect(selected.lat, selected.lng);
                onClose();
              }
            }}
            disabled={!selected}
          >
            <Text style={styles.confirmText}>Confirm Location</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f9', marginTop: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#1B365D' },
  headerTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  closeText: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  mapWrap: { flex: 1 },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  loadingText: { marginTop: 8, color: '#1B365D' },
  footer: { padding: 16, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#cbd5e1' },
  footerText: { fontSize: 13, color: '#334e68', marginBottom: 10 },
  confirmButton: { backgroundColor: '#1B365D', paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  confirmText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
});
