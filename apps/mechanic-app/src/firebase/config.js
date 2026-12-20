import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

// TODO: Replace with your actual Firebase web config keys from the Firebase console
const firebaseConfig = {
  apiKey: "AIzaSyCEFAqFMz8JTYiZjD4dfhgptDgrqj3r9RA",
  authDomain: "roadside-assistance-548d3.firebaseapp.com",
  projectId: "roadside-assistance-548d3",
  storageBucket: "roadside-assistance-548d3.firebasestorage.app",
  messagingSenderId: "1007614302984",
  appId: "1:1007614302984:web:dc395fb7b2dc0bf0726abd"
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});
export const db = getFirestore(app);
export const storage = getStorage(app);
