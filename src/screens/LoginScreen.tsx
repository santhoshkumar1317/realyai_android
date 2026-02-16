import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  Platform,
} from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';

const LoginScreen = ({ navigation }: any) => {
  const { login, loginAsGuest, loginWithEmailPassword } = useAuth();
  const { isDarkMode } = useTheme();

  const signInWithGoogle = async () => {
    try {
      await login();
    } catch (error) {
      Alert.alert('Error', 'Google Sign-In failed');
      console.error(error);
    }
  };

  const signInAsGuest = async () => {
    try {
      await loginAsGuest();
    } catch (error) {
      Alert.alert('Error', 'Guest Login failed');
      console.error(error);
    }
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF' },
      ]}
    >
      <Image
        source={require('../assets/app_icon.jpg')}
        style={[
          styles.logo,
          {
            borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
            backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
          },
        ]}
      />
      <Text
        style={[
          styles.headerTitle,
          { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
        ]}
      >
        RealYAI
      </Text>
      <Text
        style={[styles.subtitle, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}
      >
        Leads. Logic. Leverage.
      </Text>
      <Text
        style={[
          styles.welcomeText,
          { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
        ]}
      >
        Welcome Back
      </Text>
      <Text
        style={[
          styles.signInText,
          { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
        ]}
      >
        Sign in to access your AI-powered real estate dashboard
      </Text>

      <TouchableOpacity
        style={[
          styles.googleButton,
          {
            backgroundColor: '#6C5CE7',
            borderRadius: 20,
            ...Platform.select({
              ios: {
                shadowColor: isDarkMode ? '#000' : '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: isDarkMode ? 0.25 : 0.1,
                shadowRadius: 12,
              },
              android: {
                elevation: isDarkMode ? 6 : 4,
              },
            }),
          },
        ]}
        onPress={signInWithGoogle}
      >
        <Text style={styles.googleButtonText}>Continue with Google</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.guestButton,
          {
            borderColor: '#6C5CE7',
            borderWidth: 2,
            borderRadius: 20,
            marginTop: 16,
          },
        ]}
        onPress={signInAsGuest}
      >
        <Text style={[styles.guestButtonText, { color: '#6C5CE7' }]}>Sign in as Guest</Text>
      </TouchableOpacity>
    </View>
  );
};

// ... update styles ...

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logo: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    marginBottom: 28,
  },
  headerTitle: {
    fontSize: 36,
    fontWeight: '800',
    marginBottom: 8,
    fontFamily: 'System',
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 40,
    fontFamily: 'System',
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 12,
    fontFamily: 'System',
  },
  signInText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 44,
    lineHeight: 24,
    fontFamily: 'System',
  },
  googleButton: {
    width: '100%',
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    fontFamily: 'System',
  },
  guestButton: {
    width: '100%',
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  guestButtonText: {
    fontSize: 18,
    fontWeight: '700',
    fontFamily: 'System',
  },
});

export default LoginScreen;
