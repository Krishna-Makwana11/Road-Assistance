import React, { useState } from 'react';
import { StyleSheet, View, Modal, TouchableOpacity } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';

export default function LeafletMap({ userLocation, garages = [] }) {
  const [fullScreen, setFullScreen] = useState(false);
  const lat = userLocation?.lat || 22.7196;
  const lng = userLocation?.lng || 75.8577;
  const mechLat = garages[0]?.location?.lat || lat;
  const mechLng = garages[0]?.location?.lng || lng;
  const mechName = garages[0]?.garageName || 'Mechanic';

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
      <style>
        body, html { margin: 0; padding: 0; height: 100%; width: 100%; background: #f8fafc; }
        #map { height: 100%; width: 100%; }
        .leaflet-control-attribution { display: none; }
      </style>
    </head>
    <body>
      <div id="map"></div>
      <script>
        var map = L.map('map', { zoomControl: true }).setView([${lat}, ${lng}], 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);

        var userIcon = L.icon({
          iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',
          iconSize: [25, 41], iconAnchor: [12, 41]
        });
        L.marker([${lat}, ${lng}], {icon: userIcon}).addTo(map);

        var mechIcon = L.icon({
          iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
          iconSize: [25, 41], iconAnchor: [12, 41]
        });
        L.marker([${mechLat}, ${mechLng}], {icon: mechIcon}).addTo(map);

        var latlngs = [[${lat}, ${lng}], [${mechLat}, ${mechLng}]];
        var polyline = L.polyline(latlngs, {color: '#1E3A8A', weight: 4, opacity: 0.7}).addTo(map);
        map.fitBounds(polyline.getBounds(), { padding: [50, 50] });
      </script>
    </body>
    </html>
  `;

  return (
    <View style={styles.container}>
      <WebView
        originWhitelist={['*']}
        source={{ html: htmlContent }}
        style={styles.webview}
        javaScriptEnabled={true}
        domStorageEnabled={true}
      />

      <TouchableOpacity style={styles.fullScreenButton} onPress={() => setFullScreen(true)}>
        <Ionicons name="expand" size={20} color="#FFF" />
      </TouchableOpacity>

      <Modal visible={fullScreen} animationType="slide" transparent={false}>
        <View style={styles.fullScreenContainer}>
          <WebView source={{ html: htmlContent }} style={styles.webview} javaScriptEnabled={true} />
          <TouchableOpacity style={styles.closeButton} onPress={() => setFullScreen(false)}>
            <Ionicons name="close" size={28} color="#FFF" />
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden', backgroundColor: '#e2e8f0' },
  webview: { flex: 1 },
  fullScreenButton: { position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(30, 58, 138, 0.9)', padding: 8, borderRadius: 8, zIndex: 10 },
  fullScreenContainer: { flex: 1 },
  closeButton: { position: 'absolute', top: 40, right: 20, backgroundColor: 'rgba(0,0,0,0.6)', padding: 10, borderRadius: 20, zIndex: 10 }
});
