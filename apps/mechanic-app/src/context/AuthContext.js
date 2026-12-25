import React, { createContext, useState, useEffect } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [garageProfile, setGarageProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!isMounted) return;
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const docRef = doc(db, 'garages', firebaseUser.uid);
          const docSnap = await getDoc(docRef);
          if (isMounted) {
            if (docSnap.exists()) {
              setGarageProfile({ id: docSnap.id, ...docSnap.data() });
            } else {
              setGarageProfile(null);
            }
          }
        } catch (error) {
          console.error("Error fetching garage profile:", error);
          if (isMounted) setGarageProfile(null);
        }
      } else {
        if (isMounted) setGarageProfile(null);
      }
      if (isMounted) setLoading(false);
    });

    // Fallback timeout in case Firestore hangs or blocks connection
    const timer = setTimeout(() => {
      if (isMounted && loading) {
        setLoading(false);
      }
    }, 4000);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
  };

  const register = async (email, password) => {
    return createUserWithEmailAndPassword(auth, email, password);
  };

  const logout = async () => {
    await signOut(auth);
    // Also clear online status so user app doesn't show mechanic as online after logout
    try {
      if (user?.uid) {
        const garageRef = doc(db, 'garages', user.uid);
        await updateDoc(garageRef, { isOnline: false });
      }
    } catch (error) {
      console.error("Error clearing online status on logout:", error);
    }
    setGarageProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, garageProfile, setGarageProfile, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
