import { createContext, useContext, useState, useEffect } from 'react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from '../firebase';
import api from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const token = await firebaseUser.getIdToken();
          localStorage.setItem('authToken', token);
          const { data } = await api.post('/auth/login', {
            firebaseUID: firebaseUser.uid,
            email: firebaseUser.email,
            name: firebaseUser.displayName,
          });
          setUser(firebaseUser);
          setUserProfile(data.user);
        } catch (error) {
          console.error('Auth sync error:', error);
          setUser(null);
          setUserProfile(null);
          localStorage.removeItem('authToken');
        }
      } else {
        setUser(null);
        setUserProfile(null);
        localStorage.removeItem('authToken');
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    const token = await result.user.getIdToken();
    localStorage.setItem('authToken', token);
    const { data } = await api.post('/auth/google', {
      firebaseUID: result.user.uid,
      email: result.user.email,
      name: result.user.displayName,
      photo: result.user.photoURL,
    });
    setUserProfile(data.user);
    return data;
  };

  const loginWithEmail = async (email, password) => {
    const result = await signInWithEmailAndPassword(auth, email, password);
    const token = await result.user.getIdToken();
    localStorage.setItem('authToken', token);
    const { data } = await api.post('/auth/login', {
      firebaseUID: result.user.uid,
      email: result.user.email,
    });
    setUserProfile(data.user);
    return data;
  };

  const register = async (name, email, password, phone, dob, gender) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    const token = await result.user.getIdToken();
    localStorage.setItem('authToken', token);
    const { data } = await api.post('/auth/register', {
      firebaseUID: result.user.uid,
      email: result.user.email,
      name,
      phone,
      dob,
      gender,
    });
    setUserProfile(data.user);
    return data;
  };

  const resetPassword = async (email) => {
    await sendPasswordResetEmail(auth, email);
  };

  const logout = async () => {
    await firebaseSignOut(auth);
    await api.post('/auth/logout');
    setUser(null);
    setUserProfile(null);
    localStorage.removeItem('authToken');
  };

  const refreshProfile = async () => {
    try {
      const role = userProfile?.role;
      if (role === 'doctor') {
        const { data } = await api.get('/doctor/profile');
        setUserProfile((prev) => ({ ...prev, profile: data.profile }));
      } else if (role === 'patient') {
        const { data } = await api.get('/patient/profile');
        setUserProfile((prev) => ({ 
          ...prev, 
          profile: data.profile,
          connectedDoctorId: data.profile?.connectedDoctorId?._id || data.profile?.connectedDoctorId || prev.connectedDoctorId
        }));
      }
    } catch (error) {
      console.error('Profile refresh error:', error);
    }
  };

  const value = {
    user,
    userProfile,
    loading,
    loginWithGoogle,
    loginWithEmail,
    register,
    resetPassword,
    logout,
    refreshProfile,
    setUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
