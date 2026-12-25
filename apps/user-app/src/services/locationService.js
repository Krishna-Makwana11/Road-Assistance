import * as Location from 'expo-location';
import { Alert } from 'react-native';

export const getCurrentLocation = async () => {
  try {
    let { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert(
        'Permission Denied',
        'Location permission is required to find nearby garages.'
      );
      // Fallback default coordinates (e.g. New Delhi / Central location)
      return { lat: 28.6139, lng: 77.2090 };
    }

    // Try last known position first for instant response
    let location = await Location.getLastKnownPositionAsync({});

    if (!location) {
      // Fetch current position with balanced accuracy
      location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
    }

    if (location && location.coords) {
      return {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      };
    }

    // Fallback if coordinates are null
    return { lat: 28.6139, lng: 77.2090 };
  } catch (error) {
    console.warn('Could not fetch high accuracy GPS location, using fallback:', error);
    // Return fallback location instead of failing
    return { lat: 28.6139, lng: 77.2090 };
  }
};
