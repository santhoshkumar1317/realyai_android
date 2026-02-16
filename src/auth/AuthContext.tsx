import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  getAuth,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
} from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { apiService } from '../utils/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AuthNavigationProp } from '../types/navigation';
import { notificationService } from '../services/NotificationService';

interface AuthState {
  isLoggedIn: boolean;
  user: any;
  isAdminVerified: boolean;
  onboardingCompleted: boolean;
  isLoading: boolean;
  isTokenReady: boolean;
  pendingReferralCode: string | null;
  isCheckingOnboarding: boolean;
  isGuest: boolean;
}

interface AuthContextType extends AuthState {
  login: () => Promise<void>;
  logoutUser: () => Promise<void>;
  setAdminVerified: (verified: boolean) => void;
  getIdToken: () => Promise<string | null>;
  completeOnboarding: () => Promise<void>;
  setPendingReferralCode: (code: string) => void;
  loginAsGuest: () => Promise<void>;
  loginWithEmailPassword: (email: string, password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const navigation = useNavigation<AuthNavigationProp>();
  const [authState, setAuthState] = useState<AuthState>({
    isLoggedIn: false,
    user: null,
    isAdminVerified: false,
    onboardingCompleted: false,
    isLoading: true,
    isTokenReady: false,
    pendingReferralCode: null,
    isCheckingOnboarding: false,
    isGuest: false,
  });

  useEffect(() => {
    // Check onboarding status on app startup
    const checkOnboardingStatus = async () => {
      const status = await AsyncStorage.getItem('onboarding_completed');
      setAuthState(prev => ({
        ...prev,
        onboardingCompleted: status === 'true',
        isLoading: false,
      }));
    };
    checkOnboardingStatus();

    const subscriber = onAuthStateChanged(getAuth(), async user => {
      setAuthState(prev => ({
        ...prev,
        isLoggedIn: !!user,
        user,
        isGuest: user ? (user.isAnonymous || user.email === 'tester@realyai.io') : false,
        isAdminVerified: false, // Reset admin verification on auth state change
      }));

      // Set up API token when authenticated
      if (user) {
        try {
          const token = await getIdToken();
          if (token) {
            await apiService.setToken(token);
            setAuthState(prev => ({ ...prev, isTokenReady: true }));
            console.log('API token set for user:', user.email);

            // FCM sync moved to separate useEffect
          } else {
            console.warn('No token received from Firebase');
            setAuthState(prev => ({ ...prev, isTokenReady: false }));
          }
        } catch (error) {
          console.error('Error setting API token:', error);
          setAuthState(prev => ({ ...prev, isTokenReady: false }));
        }
      } else {
        await apiService.clearToken();
        setAuthState(prev => ({ ...prev, isTokenReady: false }));
      }
    });
    return subscriber; // unsubscribe on unmount
  }, []);

  // Sync FCM token when logged in and onboarding is completed
  useEffect(() => {
    const syncFCM = async () => {
      if (authState.isLoggedIn && authState.onboardingCompleted && authState.isTokenReady) {
        try {
          const fcmToken = await AsyncStorage.getItem('fcm_token');
          if (fcmToken) {
            console.log('Syncing FCM token (reactive)...');
            await notificationService.updateTokenInBackend(apiService, fcmToken);
          } else {
            console.log('No FCM token found (reactive), fetching...');
            await notificationService.getFCMToken(apiService);
          }
        } catch (fcmError) {
          console.error('Failed to sync FCM token (reactive):', fcmError);
        }
      }
    };
    syncFCM();
  }, [authState.isLoggedIn, authState.onboardingCompleted, authState.isTokenReady]);

  const login = async () => {
    try {
      // Configure GoogleSignin before using it
      GoogleSignin.configure({
        webClientId:
          '359874569846-uf94he4ffljmugjpkq17toaeon8lflnf.apps.googleusercontent.com',
        offlineAccess: true,
      });

      // Check if Google Play Services are available
      await GoogleSignin.hasPlayServices();

      // Get the users ID token
      const userInfo = await GoogleSignin.signIn();
      console.log('Google Sign-In Success:', JSON.stringify(userInfo, null, 2));

      const idToken = userInfo.data?.idToken || (userInfo as any).idToken;

      if (!idToken) {
        console.error('No ID token found in userInfo:', userInfo);
        throw new Error('No ID token found');
      }

      // Create a Google credential with the token
      const googleCredential = GoogleAuthProvider.credential(idToken);

      // Sign-in the user with the credential
      const userCredential = await signInWithCredential(
        getAuth(),
        googleCredential,
      );

      // setAuthState(prev => ({ ...prev, isCheckingOnboarding: true }));

      if (userCredential.user) {
        const token = await userCredential.user.getIdToken(true);
        if (token) {
          await apiService.setToken(token);
          setAuthState(prev => ({ ...prev, isTokenReady: true }));

          // Check if user exists in the backend
          try {
            const response = await apiService.checkUserExists(
              userCredential.user.uid,
            );
            if (response.exists) {
              // User exists, set onboarding completed and proceed to main app
              await AsyncStorage.setItem('onboarding_completed', 'true');
              setAuthState(prev => ({ ...prev, onboardingCompleted: true }));

              // Sync FCM token for existing user
              const fcmToken = await AsyncStorage.getItem('fcm_token');
              await apiService.verifyToken(
                fcmToken || undefined,
                Platform.OS,
                undefined,
              );

              setTimeout(() => navigation.navigate('MainTabs'), 100);
            }
          } catch (apiError) {
            console.error('API error checking user:', apiError);
          }
        }
      }
    } catch (error) {
      console.error('Detailed login error:', JSON.stringify(error, null, 2));
    } finally {
      setAuthState(prev => ({ ...prev, isCheckingOnboarding: false }));
    }
  };

  const loginWithEmailPassword = async (email: string, password: string) => {
    try {
      console.log('🚀 loginWithEmailPassword called for:', email);
      const userCredential = await signInWithEmailAndPassword(getAuth(), email, password);
      console.log('✅ Firebase Email Login Success:', userCredential.user?.uid);

      if (userCredential.user) {
        const token = await userCredential.user.getIdToken(true);
        if (token) {
          await apiService.setToken(token);
          setAuthState(prev => ({ ...prev, isTokenReady: true }));

          // Check if user exists in the backend
          const response = await apiService.checkUserExists(userCredential.user.uid);
          if (response.exists) {
            await AsyncStorage.setItem('onboarding_completed', 'true');
            setAuthState(prev => ({ ...prev, onboardingCompleted: true }));
            setTimeout(() => navigation.navigate('MainTabs'), 100);
          } else {
            setTimeout(() => navigation.navigate('Onboarding'), 100);
          }
        }
      }
    } catch (error) {
      console.error('Email login error:', error);
      throw error;
    }
  };

  const loginAsGuest = async () => {
    console.log('🚀 loginAsGuest called in AuthContext');
    try {
      // setAuthState(prev => ({ ...prev, isCheckingOnboarding: true }));
      const userCredential = await getAuth().signInAnonymously();
      console.log('✅ Firebase Anonymous Sign-In Success:', userCredential.user?.uid);
      
      if (userCredential.user) {
        const token = await userCredential.user.getIdToken(true);
        if (token) {
          await apiService.setToken(token);
          setAuthState(prev => ({ 
            ...prev, 
            isTokenReady: true,
            isGuest: true 
          }));

          // Guest mode bypasses onboarding or uses a default
          await AsyncStorage.setItem('onboarding_completed', 'true');
          setAuthState(prev => ({ ...prev, onboardingCompleted: true }));
          
          setTimeout(() => navigation.navigate('MainTabs'), 100);
        }
      }
    } catch (error) {
      console.error('Guest login error:', error);
      throw error;
    } finally {
      setAuthState(prev => ({ ...prev, isCheckingOnboarding: false }));
    }
  };

  const logoutUser = async () => {
    try {
      // Deactivate FCM token on backend before logging out
      try {
        const fcmToken = await AsyncStorage.getItem('fcm_token');
        if (fcmToken) {
          console.log('Deactivating FCM token on backend...');
          await apiService.updateFCMToken({
            fcmToken,
            isActive: false,
          });
          console.log('FCM token deactivated successfully');
        }
      } catch (fcmError) {
        console.error('Failed to deactivate FCM token during logout:', fcmError);
      }

      if (getAuth().currentUser) {
        await signOut(getAuth());
      }
      // Configure GoogleSignin before using it
      GoogleSignin.configure({
        webClientId:
          '359874569846-uf94he4ffljmugjpkq17toaeon8lflnf.apps.googleusercontent.com',
      });
      await GoogleSignin.signOut();
      await apiService.clearToken();
      // Do NOT reset onboardingCompleted on logout
      setAuthState(prev => ({
        ...prev,
        isLoggedIn: false,
        user: null,
        isAdminVerified: false,
        isTokenReady: false,
      }));
      navigation.navigate('Login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const setAdminVerified = (verified: boolean) => {
    setAuthState(prev => ({ ...prev, isAdminVerified: verified }));
  };

  const completeOnboarding = async () => {
    try {
      await AsyncStorage.setItem('onboarding_completed', 'true');
      setAuthState(prev => ({ ...prev, onboardingCompleted: true }));
    } catch (error) {
      console.error('Error saving onboarding status:', error);
    }
  };

  const getIdToken = async (): Promise<string | null> => {
    try {
      const currentUser = getAuth().currentUser;
      if (currentUser) {
        // Force refresh token to ensure it's valid
        const token = await currentUser.getIdToken(true);
        console.log('Firebase ID token retrieved and refreshed');
        return token;
      }
      return null;
    } catch (error) {
      console.error('Error getting ID token:', error);
      return null;
    }
  };

  const setPendingReferralCode = (code: string) => {
    setAuthState(prev => ({ ...prev, pendingReferralCode: code }));
  };

  return (
    <AuthContext.Provider
      value={{
        ...authState,
        login,
        logoutUser,
        setAdminVerified,
        getIdToken,
        completeOnboarding,
        setPendingReferralCode,
        loginAsGuest,
        loginWithEmailPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
