/**
 * RealYAI - Real Estate CRM App
 * @format
 */

import React from 'react';
import {
  StatusBar,
  StyleSheet,
  View,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { enableScreens } from 'react-native-screens';
import { AuthProvider, useAuth } from './src/auth/AuthContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { SubscriptionProvider } from './src/context/SubscriptionContext';
import './src/utils/firebase'; // Initialize Firebase
import * as RNIap from 'react-native-iap';
import { isRuntimeAlive } from 'react-native-nitro-modules';
import Svg, { Path } from 'react-native-svg'; // ✅ SVG icons only
import * as semver from 'semver';
import { apiService } from './src/utils/api';
import { notificationService } from './src/services/NotificationService';
// @ts-ignore
import { getInstallReferrerInfo } from 'react-native-play-install-referrer';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Enable screens for better performance
enableScreens();

const appVersion = require('./package.json').version;

// Screens
import OnboardingScreen from './src/screens/OnboardingScreen';
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import PropertiesScreen from './src/screens/PropertiesScreen'; // still imported (used in stack)
import PropertyDetailsScreen from './src/screens/PropertyDetailsScreen';
import AddEditPropertyScreen from './src/screens/AddEditPropertyScreen';
import LeadsScreen from './src/screens/LeadsScreen'; // still imported (used in stack)
// import LeadDetailsScreen from './src/screens/LeadDetailsScreen';
// import ChatDetailScreen from './src/screens/ChatDetailScreen';
import StatisticsScreen from './src/screens/StatisticsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import EditProfileScreen from './src/screens/EditProfileScreen';
import FeedbackScreen from './src/screens/FeedbackScreen';
import ReelsScreen from './src/screens/ReelsScreen';
// import SchedulesScreen from './src/screens/SchedulesScreen';
import SubscriptionDetailsScreen from './src/screens/SubscriptionDetailsScreen';
import BotConfigurationScreen from './src/screens/BotConfigurationScreen';
import SubscriptionPlansScreen from './src/screens/SubscriptionPlansScreen';
import ReferralScreen from './src/screens/ReferralScreen';
import TelegramLeadsScreen from './src/screens/TelegramLeadsScreen';
import WhatsAppLeadsScreen from './src/screens/WhatsAppLeadsScreen';
import EmailLeadsScreen from './src/screens/EmailLeadsScreen';
import TermsAndConditionsScreen from './src/screens/TermsAndConditionsScreen';
import { PartnerDashboardScreen } from './src/screens/PartnerDashboardScreen';
import { RequestPayoutScreen } from './src/screens/RequestPayoutScreen';

// ✅ SVG ICONS — lightweight, resolution-independent, theme-compliant
const DashboardIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"
      fill={color}
    />
  </Svg>
);

const ReelsIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"
      fill={color}
    />
  </Svg>
);

const ScheduleIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z"
      fill={color}
    />
  </Svg>
);

const ProfileIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"
      fill={color}
    />
  </Svg>
);

// Stack & Tab setup
const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Main tab navigator (✅ Properties & Leads REMOVED)
const MainTabNavigator = () => {
  const { isDarkMode } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: isDarkMode ? '#6C5CE7' : '#1A1F71',
        tabBarInactiveTintColor: isDarkMode ? '#B0B8D0' : '#5C668C',
        tabBarStyle: {
          backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF',
          borderTopWidth: 1,
          borderTopColor: isDarkMode ? 'rgba(255,255,255,0.1)' : '#EDF0F7',
          height: 70,
          paddingBottom: 8,
          paddingTop: 6,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 6,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          marginBottom: 2,
          fontFamily: 'System',
        },
        tabBarIconStyle: {
          marginTop: 4,
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ color, size }) => (
            <DashboardIcon color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Reels"
        component={ReelsScreen}
        options={{
          tabBarLabel: 'Reels',
          tabBarIcon: ({ color, size }) => (
            <ReelsIcon color={color} size={size} />
          ),
        }}
      />
      {/* <Tab.Screen
        name="Schedules"
        component={SchedulesScreen}
        options={{
          tabBarLabel: 'Schedules',
          tabBarIcon: ({ color, size }) => (
            <ScheduleIcon color={color} size={size} />
          ),
        }}
      /> */}
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <ProfileIcon color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const AppNavigator = () => {
  const { isLoggedIn, onboardingCompleted, isLoading, isCheckingOnboarding } = useAuth();

  if (isLoading || isCheckingOnboarding) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6C5CE7" />
      </View>
    );
  }


  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
    >
      {isLoggedIn && onboardingCompleted ? (
        <>
          <Stack.Screen name="MainTabs" component={MainTabNavigator} />
          <Stack.Screen name="Properties" component={PropertiesScreen} />
          <Stack.Screen name="Leads" component={LeadsScreen} />
          <Stack.Screen name="PropertyDetails" component={PropertyDetailsScreen} />
          <Stack.Screen name="AddEditProperty" component={AddEditPropertyScreen} />
          <Stack.Screen name="Statistics" component={StatisticsScreen} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} />
          <Stack.Screen name="Feedback" component={FeedbackScreen} />
          <Stack.Screen name="ReferralScreen" component={ReferralScreen} />
          <Stack.Screen
            name="SubscriptionDetails"
            component={SubscriptionDetailsScreen}
          />
          <Stack.Screen
            name="SubscriptionPlans"
            component={SubscriptionPlansScreen}
          />
          <Stack.Screen
            name="BotConfiguration"
            component={BotConfigurationScreen}
          />
          <Stack.Screen name="TelegramLeads" component={TelegramLeadsScreen} />
          <Stack.Screen name="WhatsAppLeads" component={WhatsAppLeadsScreen} />
          <Stack.Screen name="EmailLeads" component={EmailLeadsScreen} />
          <Stack.Screen name="PartnerDashboard" component={PartnerDashboardScreen} />
          <Stack.Screen name="RequestPayout" component={RequestPayoutScreen} />
        </>
      ) : (
        <>
          {!onboardingCompleted && (
            <Stack.Screen name="Onboarding" component={OnboardingScreen} />
          )}
          <Stack.Screen name="Login" component={LoginScreen} />
        </>
      )}
      <Stack.Screen
        name="TermsAndConditions"
        component={TermsAndConditionsScreen}
      />
    </Stack.Navigator>
  );
};

const AppContent = () => {
  const { isDarkMode } = useTheme();
  const { setPendingReferralCode } = useAuth();

  React.useEffect(() => {
    const initializeApp = async () => {
      const checkNitroReady = () =>
        new Promise<void>(resolve => {
          const check = () => {
            if (isRuntimeAlive()) {
              resolve();
            } else {
              setTimeout(check, 100);
            }
          };
          check();
        });

      try {
        await checkNitroReady();
        console.log('🔌 [IAP] Initializing connection...');
        const connected = await RNIap.initConnection();
        console.log(`🔌 [IAP] Connection initialized: ${connected}`);
        if (!connected) {
          console.warn('⚠️ [IAP] initConnection returned false. Billing might not be available.');
        }
      } catch (error) {
        console.error('❌ [IAP] Failed to initialize connection:', error);
      }

      // Check Google Play Install Referrer
      if (Platform.OS === 'android') {
        try {
          console.log('Checking Google Play Install Referrer...');
          
          getInstallReferrerInfo(async (info: any, error: any) => {
            if (info && info.installReferrer) {
              console.log('Install Referrer Result:', info);
              const referrerStr = info.installReferrer;
              // Parse referral code from referrer string
              // Link format: details?id=com.realyai.app&referrer=utm_source%3Dreferral%26utm_content%3DCODE
              // The referrer string will be like: utm_source=referral&utm_content=CODE
              // Or it might be encoded: utm_source%3Dreferral%26utm_content%3DCODE
              
              const decodedReferrer = decodeURIComponent(referrerStr);
              console.log('Decoded Referrer:', decodedReferrer);

              const params = decodedReferrer.split('&');
              let foundCode = '';
              for (const param of params) {
                const [key, value] = param.split('=');
                if (key === 'utm_content' && value) {
                  foundCode = value;
                  break;
                }
              }

              if (foundCode) {
                console.log('Captured Referral Code from Play Store:', foundCode);
                await AsyncStorage.setItem('pending_referral_code', foundCode);
                setPendingReferralCode(foundCode);
              }
            } else if (error) {
              console.log('Install Referrer Error:', error.message, 'Code:', error.responseCode);
            }
          });
        } catch (error) {
          console.error('Failed to get install referrer:', error);
        }
      }

      // Check for app updates
      try {
        const response = await apiService.getLatestVersion();
        if (response.success && response.version) {
          const latestVersion = response.version;
          console.log('Current app version:', appVersion);
          console.log('Latest Play Store version:', latestVersion);

          if (semver.lt(appVersion, latestVersion)) {
            Alert.alert(
              'Update Available',
              'A new version of the app is available on Play Store. Please update to continue using the latest features.',
              [
                {
                  text: 'Update Now',
                  onPress: () => {
                    Linking.openURL('market://details?id=com.realyai.app');
                  },
                },
                {
                  text: 'Later',
                  style: 'cancel',
                },
              ],
            );
          }
        }
      } catch (error) {
        console.error('Failed to check for app updates:', error);
      }
    };

    initializeApp();

    return () => {
      RNIap.endConnection().catch(err =>
        console.warn('Failed to end IAP connection:', err),
      );
    };
  }, []);

  // Initialize Notifications
  React.useEffect(() => {
    const initNotifications = async () => {
      const hasPermission = await notificationService.requestUserPermission();
      if (hasPermission) {
        await notificationService.initializeDefaultChannel();
        await notificationService.getFCMToken(apiService);
      }
    };
    
    initNotifications();
    const unsubscribe = notificationService.createNotificationListeners(apiService);

    return () => {
      unsubscribe();
    };
  }, []);

  return (
    <>
      <StatusBar
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor={isDarkMode ? '#2C2F5A' : '#F8FAFF'}
        translucent={false}
      />
      <AppNavigator />
    </>
  );
};

function App() {
  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <ThemeProvider>
          <NavigationContainer>
            <AuthProvider>
              <SubscriptionProvider>
                <AppContent />
              </SubscriptionProvider>
            </AuthProvider>
          </NavigationContainer>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2C2F5A',
  },
});

export default App;
