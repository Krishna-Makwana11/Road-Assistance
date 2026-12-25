import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { geohashQueryBounds, distanceBetween } from 'geofire-common';

export const getNearbyGarages = async (centerLat, centerLng, radiusInKm = 10, serviceFilter = null) => {
  try {
    const radiusInM = radiusInKm * 1000;
    const bounds = geohashQueryBounds([centerLat, centerLng], radiusInM);
    const promises = bounds.map(async (b) => {
      const q = query(
        collection(db, 'garages'),
        where('location.geohash', '>=', b[0]),
        where('location.geohash', '<=', b[1])
      );
      const snapshot = await getDocs(q);
      const matchingGarages = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const lat = data.location?.lat;
        const lng = data.location?.lng;

        if (lat && lng) {
          const distanceInKm = distanceBetween([lat, lng], [centerLat, centerLng]);
          const distanceInM = distanceInKm * 1000;

          if (distanceInM <= radiusInM && data.status === 'approved' && data.isOnline === true) {
            // Service filter check
            if (!serviceFilter || (data.services && data.services.includes(serviceFilter))) {
              matchingGarages.push({
                id: docSnap.id,
                ...data,
                distance: distanceInKm.toFixed(1)
              });
            }
          }
        }
      });
      return matchingGarages;
    });

    const snapshots = await Promise.all(promises);
    const results = [];
    const ids = new Set();

    snapshots.forEach((garageList) => {
      garageList.forEach((garage) => {
        if (!ids.has(garage.id)) {
          ids.add(garage.id);
          results.push(garage);
        }
      });
    });

    // Sort by distance
    results.sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));
    return results;
  } catch (error) {
    console.error('Error fetching nearby garages:', error);
    return [];
  }
};

export const getGarageDetails = async (garageId) => {
  try {
    const docRef = doc(db, 'garages', garageId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  } catch (error) {
    console.error('Error getting garage details:', error);
    return null;
  }
};
