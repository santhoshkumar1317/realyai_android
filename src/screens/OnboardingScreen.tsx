/* eslint-disable react-native/no-inline-styles */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
} from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { apiService } from '../utils/api';

const OnboardingScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { isDarkMode } = useTheme();
  const { completeOnboarding, pendingReferralCode, login, loginAsGuest, isLoggedIn } = useAuth();
  const [currentSlide, setCurrentSlide] = useState(isLoggedIn ? 2 : 0);
  const [termsAccepted, setTermsAccepted] = useState(isLoggedIn);
  const [profileData, setProfileData] = useState({
    username: '',
    companyName: '',
    phoneNumber: '',
    referralCode: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [referralCodeValid, setReferralCodeValid] = useState<boolean | null>(
    null,
  );
  const [referralCodeError, setReferralCodeError] = useState('');

  useEffect(() => {
    const checkCapturedReferral = async () => {
      // Priority 1: Direct link params (e.g. from a website deep link)
      const params = route.params as any;
      if (params?.ref) {
        setProfileData(prev => ({ ...prev, referralCode: params.ref }));
        validateReferralCode(params.ref);
        return;
      }

      // Priority 2: Captured install referrer from Play Store (via AsyncStorage)
      try {
        const storedCode = await AsyncStorage.getItem('pending_referral_code');
        if (storedCode && !profileData.referralCode) {
          console.log('Using stored referral code from Play Store:', storedCode);
          setProfileData(prev => ({ ...prev, referralCode: storedCode }));
          validateReferralCode(storedCode);
        }
      } catch (error) {
        console.error('Error reading stored referral code:', error);
      }
    };

    checkCapturedReferral();
  }, [route.params]);

  // Priority 3: Reactive update from AuthContext (if captured while on this screen)
  useEffect(() => {
    if (pendingReferralCode && !profileData.referralCode) {
      console.log('Reactive update: Using pending referral code from Auth state:', pendingReferralCode);
      setProfileData(prev => ({ ...prev, referralCode: pendingReferralCode }));
      validateReferralCode(pendingReferralCode);
    }
  }, [pendingReferralCode]);

  const validateReferralCode = async (code: string) => {
    if (!code.trim()) {
      setReferralCodeValid(null);
      setReferralCodeError('');
      return;
    }

    try {
      await apiService.validateReferralCode(code);
      setReferralCodeValid(true);
      setReferralCodeError('');
    } catch (error: any) {
      setReferralCodeValid(false);
      setReferralCodeError(error.message || 'Invalid referral code');
    }
  };

  const renderSlide = () => {
    switch (currentSlide) {
      case 0:
        return (
          <View style={styles.slide}>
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
                styles.title,
                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
              ]}
            >
              Welcome to RealYAI
            </Text>
            <Text
              style={[
                styles.subtitle,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Terms & Conditions
            </Text>
            <ScrollView
              style={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              <Text
                style={[
                  styles.termsText,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                By using RealYAI, you agree to our terms and conditions.
              </Text>
              <Text
                style={[
                  styles.termsText,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                {
                  '\n• All data is stored securely\n• We respect your privacy\n• Service usage terms apply\n\n'
                }
                Please read our full terms and conditions.
              </Text>
            </ScrollView>
            <View style={styles.checkboxContainer}>
              <TouchableOpacity
                style={[
                  styles.checkbox,
                  {
                    backgroundColor: termsAccepted ? '#6C5CE7' : 'transparent',
                    borderColor: isDarkMode ? '#B0B8D0' : '#5C668C',
                  },
                ]}
                onPress={() => setTermsAccepted(!termsAccepted)}
              >
                {termsAccepted && <Text style={styles.checkmark}>✓</Text>}
              </TouchableOpacity>
              <View style={styles.checkboxLabelContainer}>
                <Text
                  style={[
                    styles.checkboxLabel,
                    { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                  ]}
                >
                  I accept the{' '}
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    navigation.navigate('TermsAndConditions' as never)
                  }
                >
                  <Text
                    style={[
                      styles.checkboxLabel,
                      { color: '#6C5CE7', textDecorationLine: 'underline' },
                    ]}
                  >
                    terms and conditions
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
            <TouchableOpacity
              style={[
                styles.button,
                {
                  backgroundColor: termsAccepted ? '#6C5CE7' : '#64748B',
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
              onPress={() => setCurrentSlide(1)}
              disabled={!termsAccepted || isLoading}
            >
              <Text style={styles.buttonText}>
                {isLoading ? 'Loading...' : 'Continue'}
              </Text>
            </TouchableOpacity>
          </View>
        );

      case 1:
        return (
          <View style={styles.slide}>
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
                styles.title,
                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
              ]}
            >
              Sign In
            </Text>
            <Text
              style={[
                styles.subtitle,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Connect with Google
            </Text>
            <View style={styles.slideContent}>
              <Text
                style={[
                  styles.loginText,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                Sign in with your Google account to get started with RealYAI
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.button,
                {
                  backgroundColor: '#6C5CE7',
                  borderRadius: 20,
                  opacity: isLoading ? 0.7 : 1,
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
              onPress={async () => {
                setIsLoading(true);
                try {
                  await login();
                  // If we are still on this screen (login succeeded but onboarding pending), move to profile slide
                  console.log('Login successful, moving to slide 2');
                  setCurrentSlide(2);
                } catch (error) {
                  console.error('Login failed in Onboarding:', error);
                } finally {
                  setIsLoading(false);
                }
              }}
              disabled={isLoading}
            >
              <Text style={styles.buttonText}>
                {isLoading ? 'Loading...' : 'Continue with Google'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.guestButton,
                {
                  borderColor: '#6C5CE7',
                  borderWidth: 2,
                  borderRadius: 20,
                  width: '100%',
                  marginTop: 12,
                },
              ]}
              onPress={async () => {
                console.log('Guest button pressed in Onboarding');
                setIsLoading(true);
                try {
                  await loginAsGuest();
                } catch (error) {
                  console.error('Guest login failed:', error);
                  Alert.alert('Error', 'Guest Sign-In failed');
                } finally {
                  setIsLoading(false);
                }
              }}
            >
              <Text style={[styles.guestButtonText, { color: '#6C5CE7' }]}>Sign in as Guest</Text>
            </TouchableOpacity>
          </View>
        );

      case 2:
        return (
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.slide}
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
                styles.title,
                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
              ]}
            >
              Complete Your Profile
            </Text>
            <Text
              style={[
                styles.subtitle,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Tell us about yourself
            </Text>
            <ScrollView
              style={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              <Text
                style={[
                  styles.profileText,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                Please provide your details to complete setup
              </Text>
              <View style={styles.formContainer}>
                <View style={styles.inputGroup}>
                  <Text
                    style={[
                      styles.inputLabel,
                      { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                    ]}
                  >
                    Username
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: isDarkMode ? '#2C2F5A' : '#FFFFFF',
                        borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                        color: isDarkMode ? '#FFFFFF' : '#1A1F71',
                      },
                    ]}
                    placeholder="Enter your username"
                    placeholderTextColor={isDarkMode ? '#767FAB' : '#94A3B8'}
                    value={profileData.username}
                    onChangeText={text =>
                      setProfileData(prev => ({ ...prev, username: text }))
                    }
                    autoCapitalize="none"
                    selectionColor="#6C5CE7"
                  />
                </View>
                <View style={styles.inputGroup}>
                  <Text
                    style={[
                      styles.inputLabel,
                      { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                    ]}
                  >
                    Company Name
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: isDarkMode ? '#2C2F5A' : '#FFFFFF',
                        borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                        color: isDarkMode ? '#FFFFFF' : '#1A1F71',
                      },
                    ]}
                    placeholder="Enter your company name"
                    placeholderTextColor={isDarkMode ? '#767FAB' : '#94A3B8'}
                    value={profileData.companyName}
                    onChangeText={text =>
                      setProfileData(prev => ({ ...prev, companyName: text }))
                    }
                    selectionColor="#6C5CE7"
                  />
                </View>
                <View style={styles.inputGroup}>
                  <Text
                    style={[
                      styles.inputLabel,
                      { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                    ]}
                  >
                    Phone Number
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: isDarkMode ? '#2C2F5A' : '#FFFFFF',
                        borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                        color: isDarkMode ? '#FFFFFF' : '#1A1F71',
                      },
                    ]}
                    placeholder="Enter your phone number"
                    placeholderTextColor={isDarkMode ? '#767FAB' : '#94A3B8'}
                    value={profileData.phoneNumber}
                    onChangeText={text =>
                      setProfileData(prev => ({ ...prev, phoneNumber: text }))
                    }
                    keyboardType="phone-pad"
                    selectionColor="#6C5CE7"
                  />
                </View>
                <View style={styles.inputGroup}>
                  <Text
                    style={[
                      styles.inputLabel,
                      { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                    ]}
                  >
                    Referral Code (Optional)
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: isDarkMode ? '#2C2F5A' : '#FFFFFF',
                        borderColor: isDarkMode
                          ? referralCodeValid === false
                            ? '#EF4444'
                            : referralCodeValid === true
                            ? '#10B981'
                            : '#4A4E7A'
                          : referralCodeValid === false
                          ? '#EF4444'
                          : referralCodeValid === true
                          ? '#10B981'
                          : '#EDF0F7',
                        color: isDarkMode ? '#FFFFFF' : '#1A1F71',
                      },
                    ]}
                    placeholder="Enter referral code"
                    placeholderTextColor={isDarkMode ? '#767FAB' : '#94A3B8'}
                    value={profileData.referralCode}
                    onChangeText={async text => {
                      setProfileData(prev => ({ ...prev, referralCode: text }));
                      await validateReferralCode(text);
                    }}
                    autoCapitalize="characters"
                    selectionColor="#6C5CE7"
                  />
                  {referralCodeError ? (
                    <Text style={styles.errorText}>{referralCodeError}</Text>
                  ) : referralCodeValid === true ? (
                    <Text style={styles.successText}>
                      ✓ Valid referral code
                    </Text>
                  ) : null}
                </View>
              </View>
            </ScrollView>
            <TouchableOpacity
              style={[
                styles.button,
                {
                  backgroundColor:
                    profileData.username.trim() &&
                    profileData.companyName.trim() &&
                    profileData.phoneNumber.trim()
                      ? '#6C5CE7'
                      : '#64748B',
                  borderRadius: 20,
                  opacity:
                    !profileData.username.trim() ||
                    !profileData.companyName.trim() ||
                    !profileData.phoneNumber.trim() ||
                    isLoading
                      ? 0.7
                      : 1,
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
              onPress={handleCompleteOnboarding}
              disabled={
                !profileData.username.trim() ||
                !profileData.companyName.trim() ||
                !profileData.phoneNumber.trim() ||
                isLoading
              }
            >
              <Text style={styles.buttonText}>
                {isLoading ? 'Loading...' : 'Complete Setup'}
              </Text>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        );

      default:
        return null;
    }
  };

  const handleCompleteOnboarding = async () => {
    try {
      setIsLoading(true);
      const currentUser = getAuth().currentUser;
      if (!currentUser) {
        throw new Error('No authenticated user found');
      }

      const profilePayload: any = {
        firebaseUid: currentUser.uid,
        email: currentUser.email,
        username: profileData.username.trim(),
        companyName: profileData.companyName.trim(),
        phoneNumber: profileData.phoneNumber.trim(),
      };

      // Get FCM token for push notifications
      try {
        const fcmToken = await AsyncStorage.getItem('fcm_token');
        if (fcmToken) {
          profilePayload.fcmToken = fcmToken;
          profilePayload.deviceType = Platform.OS;
        }
      } catch (fcmError) {
        console.error('Error fetching FCM token for onboarding:', fcmError);
      }

      // Include referral code if provided (backend will validate and apply it)
      if (profileData.referralCode.trim()) {
        profilePayload.referralCode = profileData.referralCode
          .trim()
          .toUpperCase();
      }

      const response = await apiService.createProfile(profilePayload);
      console.log('Profile creation response:', response);

      // Clear the pending referral code after successful profile creation
      await AsyncStorage.removeItem('pending_referral_code');

      // Store the generated referral code for future use (if available)
      if (response.user?.referralCode) {
        console.log('Generated referral code:', response.user.referralCode);
        await AsyncStorage.setItem(
          'user_referral_code',
          response.user.referralCode,
        );
      } else {
        console.log('No referral code generated (creation may have failed)');
      }

      await AsyncStorage.setItem('onboarding_completed', 'true');
      completeOnboarding();
      navigation.navigate('MainTabs' as never); // ✅ Fixed TS error
    } catch (error: any) {
      console.error('Error completing onboarding:', error);
      if (
        error.status === 409 &&
        error.message?.toLowerCase().includes('phone number already registered')
      ) {
        Alert.alert(
          'Phone Number Already Registered',
          'This phone number is already associated with an existing account. Please use a different phone number.',
          [{ text: 'OK' }],
        );
      } else if (
        error.status === 409 &&
        error.message?.toLowerCase().includes('username already taken')
      ) {
        Alert.alert(
          'Username Already Taken',
          'This username is already taken. Please choose a different username.',
          [{ text: 'OK' }],
        );
      } else if (
        error.status === 409 &&
        error.message?.toLowerCase().includes('email already registered')
      ) {
        // Email already registered, redirect to dashboard
        await AsyncStorage.setItem('onboarding_completed', 'true');
        completeOnboarding();
        navigation.navigate('MainTabs' as never);
        return;
      } else {
        Alert.alert('Error', error.message || 'Failed to complete setup');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF' },
      ]}
    >
      {renderSlide()}

      {/* Pagination dots */}
      <View style={styles.pagination}>
        {[0, 1, 2].map(index => (
          <View
            key={index}
            style={[
              styles.dot,
              {
                backgroundColor:
                  index === currentSlide
                    ? '#6C5CE7'
                    : isDarkMode
                    ? 'rgba(255, 255, 255, 0.3)'
                    : 'rgba(0, 0, 0, 0.2)',
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  slide: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 80 : 60,
  },
  logo: {
    width: 100,
    height: 100,
    marginBottom: 28,
    borderRadius: 50,
    borderWidth: 2,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 10,
    textAlign: 'center',
    fontFamily: 'System',
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 32,
    textAlign: 'center',
    fontFamily: 'System',
  },
  slideContent: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { flex: 1, width: '100%' },
  termsText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
    fontFamily: 'System',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    alignSelf: 'center',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    marginRight: 10,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmark: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  checkboxLabel: { fontSize: 14, textAlign: 'center', fontFamily: 'System' },
  checkboxLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  loginText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
    fontFamily: 'System',
  },
  profileText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    fontFamily: 'System',
  },
  button: {
    width: '100%',
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 20,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    fontFamily: 'System',
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
  },
  dot: { width: 8, height: 8, borderRadius: 4, marginHorizontal: 4 },
  formContainer: { width: '100%', paddingHorizontal: 4 },
  inputGroup: { marginBottom: 20 },
  guestButton: {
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
  inputLabel: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
    fontFamily: 'System',
  },
  input: {
    height: 56,
    paddingHorizontal: 20,
    fontSize: 16,
    borderRadius: 20,
    borderWidth: 1,
    fontFamily: 'System',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 6,
    fontFamily: 'System',
  },
  successText: {
    color: '#10B981',
    fontSize: 12,
    marginTop: 6,
    fontFamily: 'System',
  },
});

export default OnboardingScreen;
