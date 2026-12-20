import React, { createContext, useState, useEffect } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [garageProfile, setGarageProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        // Fetch garage profile associated with this UID
        try {
          const docRef = doc(db, 'garages', firebaseUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setGarageProfile({ id: docSnap.id, ...docSnap.data() });
          } else {
            setGarageProfile(null);
          }
        } catch (error) {
          console.error("Error fetching garage profile:", error);
          setGarageProfile(null);
        }
      } else {
        setGarageProfile(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const login = async (email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
  };

  const register = async (email, password) => {
    return createUserWithEmailAndPassword(auth, email, password);
  };

  const logout = async () => {
    await signOut(auth);
    setGarageProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, garageProfile, setGarageProfile, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
