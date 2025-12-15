import { createContext, useContext, useState, useEffect } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../utils/firebase';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Listen to authentication state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUser(user);
        // Fetch additional user data from Firestore
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            setUserData(userDoc.data());
          }
        } catch (err) {
          console.error('Error fetching user data:', err);
        }
      } else {
        setUser(null);
        setUserData(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Sign up function
  const signup = async (email, password, fullName, phone) => {
    try {
      setError(null);
      setLoading(true);

      // Create user with email and password
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Update profile with display name
      await updateProfile(user, {
        displayName: fullName,
      });

      // Create user document in Firestore
      const userDocData = {
        uid: user.uid,
        fullName,
        phone,
        email,
        currentLocation: {
          lat: null,
          lng: null,
        },
        isAvailable: false,
        activeDeliveryId: null,
        activeSenderId: null,
        rewardPoints: 0,
        totalDeliveries: 0,
        totalRequests: 0,
        rating: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await setDoc(doc(db, 'users', user.uid), userDocData);
      setUserData(userDocData);

      return { success: true };
    } catch (err) {
      console.error('Signup error:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Login function
  const login = async (email, password) => {
    try {
      setError(null);
      setLoading(true);

      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Fetch user data from Firestore
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        setUserData(userDoc.data());
      }

      return { success: true };
    } catch (err) {
      console.error('Login error:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Logout function
  const logout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setUserData(null);
      return { success: true };
    } catch (err) {
      console.error('Logout error:', err);
      setError(err.message);
      return { success: false, error: err.message };
    }
  };

  // Update user location
  const updateUserLocation = async (lat, lng) => {
    if (!user) return;

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        currentLocation: { lat, lng },
        updatedAt: new Date(),
      });

      setUserData((prev) => ({
        ...prev,
        currentLocation: { lat, lng },
      }));
    } catch (err) {
      console.error('Error updating location:', err);
    }
  };

  // Update user availability
  const updateUserAvailability = async (isAvailable) => {
    if (!user) return;

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        isAvailable,
        updatedAt: new Date(),
      });

      setUserData((prev) => ({
        ...prev,
        isAvailable,
      }));
    } catch (err) {
      console.error('Error updating availability:', err);
    }
  };

  const value = {
    user,
    userData,
    loading,
    error,
    signup,
    login,
    logout,
    updateUserLocation,
    updateUserAvailability,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;

