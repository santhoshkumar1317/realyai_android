import messaging from '@react-native-firebase/messaging';
import { PermissionsAndroid, Platform, Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { ApiService } from '../utils/api';

class NotificationService {
  /**
   * Request permissions for notifications.
   * For Android 13+ (API 33+), this triggers the system dialog.
   */
  async requestUserPermission() {
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
        );
        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          console.log('Notification permission granted');
          return true;
        } else {
          console.log('Notification permission denied');
          return false;
        }
      } catch (err) {
        console.warn(err);
        return false;
      }
    } else {
      // For iOS or older Android versions
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (enabled) {
        console.log('Authorization status:', authStatus);
      }
      return enabled;
    }
  }

  /**
   * Get the FCM token and save it to the backend if user is logged in.
   */
  async getFCMToken(apiService: ApiService) {
    try {
      console.log('Fetching FCM token from Firebase...');
      const fcmToken = await messaging().getToken();
      if (fcmToken) {
        console.log('✅ FCM Token retrieved:', fcmToken);
        // Save token locally 
        await AsyncStorage.setItem('fcm_token', fcmToken);
        
        // Check if we need to sync with backend
        const isLoggedIn = await apiService.getToken();
        console.log('Checking login status for FCM sync:', isLoggedIn ? 'Logged In' : 'Logged Out');
        if (isLoggedIn) {
          await this.updateTokenInBackend(apiService, fcmToken);
        }
      } else {
        console.log('❌ Failed to get FCM token: Token is null or empty');
      }
    } catch (error) {
      console.log('❌ Error getting FCM token:', error);
    }
  }

  /**
   * Update the FCM token in the backend.
   */
  async updateTokenInBackend(apiService: ApiService, token: string) {
    try {
        console.log('📡 Syncing FCM token to backend...');
        const response = await apiService.updateFCMToken({
          fcmToken: token,
          deviceType: Platform.OS, // 'android' or 'ios'
          deviceId: null, 
          isActive: true
        });
        console.log('✅ FCM token synced successfully. Response:', response);
    } catch (error) {
        console.log('❌ Failed to sync FCM token to backend:', error);
    }
  }

  /**
   * Initialize custom notification channels for Android.
   */
  async initializeDefaultChannel() {
    if (Platform.OS === 'android') {
      await this.initializeLeadsChannel();
      await this.initializeVideoChannel();
      return await notifee.createChannel({
        id: 'default',
        name: 'Default Channel',
        importance: AndroidImportance.DEFAULT,
      });
    }
    return 'default';
  }

  /**
   * Initialize a dedicated channel for lead messages with high importance.
   */
  async initializeLeadsChannel() {
    if (Platform.OS === 'android') {
      return await notifee.createChannel({
        id: 'leads',
        name: 'Lead Messages',
        importance: AndroidImportance.HIGH, // Pops vertically on screen
        vibration: true,
        sound: 'default',
      });
    }
    return 'leads';
  }

  /**
   * Initialize a dedicated channel for video reel updates.
   */
  async initializeVideoChannel() {
    if (Platform.OS === 'android') {
      return await notifee.createChannel({
        id: 'video_reels',
        name: 'Video Reels',
        importance: AndroidImportance.HIGH, 
        vibration: true,
        sound: 'default',
      });
    }
    return 'video_reels';
  }

  /**
   * Initialize notification listeners.
   */
  createNotificationListeners(apiService: ApiService) {
    // Listen to whether the token is refreshed
    const unsubscribeTokenRefresh = messaging().onTokenRefresh(async (fcmToken) => {
      console.log('🔄 New FCM Token refresh:', fcmToken);
      await AsyncStorage.setItem('fcm_token', fcmToken);
      
      // Try to sync with backend immediately
      try {
        const token = await AsyncStorage.getItem('auth_token');
        if (token) {
          await this.updateTokenInBackend(apiService, fcmToken);
        }
      } catch (e) {
        console.log('Token refresh sync failed');
      }
    });

    // Handle messages when app is in FOREGROUND
    const unsubscribeOnMessage = messaging().onMessage(async remoteMessage => {
      console.log('🔔 Notification received in FOREGROUND:', JSON.stringify(remoteMessage, null, 2));
      
      const title = remoteMessage.notification?.title || remoteMessage.data?.title;
      const body = remoteMessage.notification?.body || remoteMessage.data?.body;

      if (title || body) {
        // Resolve app icon asset
        const appIcon = Image.resolveAssetSource(require('../assets/app_icon.jpg'));
        
        // Determine channel based on notification type
        let channelId = 'default';
        if (remoteMessage.data?.type === 'new_lead_message') {
          channelId = 'leads';
        } else if (remoteMessage.data?.type === 'video_reel') {
          channelId = 'video_reels';
        }

        // Display a local notification using Notifee
        await notifee.displayNotification({
          title: title as string,
          body: body as string,
          android: {
            channelId: channelId,
            importance: channelId === 'leads' ? AndroidImportance.HIGH : AndroidImportance.DEFAULT,
            smallIcon: 'ic_launcher',
            largeIcon: appIcon.uri,
            color: '#2C2F5A',
            pressAction: {
              id: 'default',
            },
          },
        });
      }
    });

    // Handle interaction when app is in BACKGROUND but not quit
    const unsubscribeOnNotificationOpenedApp = messaging().onNotificationOpenedApp(remoteMessage => {
      console.log('👆 Notification caused app to open from BACKGROUND state:', JSON.stringify(remoteMessage, null, 2));
    });

    // Check if app was opened from a QUIT state via notification
    messaging()
      .getInitialNotification()
      .then(remoteMessage => {
        if (remoteMessage) {
          console.log('🚀 Notification caused app to open from QUIT state:', JSON.stringify(remoteMessage, null, 2));
        }
      });

    return () => {
      unsubscribeTokenRefresh();
      unsubscribeOnMessage();
      unsubscribeOnNotificationOpenedApp();
    };
  }
  
  /**
   * Handle background messages.
   * This must be called outside of the component lifecycle, usually in index.js.
   */
  setBackgroundMessageHandler() {
      messaging().setBackgroundMessageHandler(async remoteMessage => {
        console.log('💤 Notification received in BACKGROUND/QUIT state:', JSON.stringify(remoteMessage, null, 2));
        
        const title = remoteMessage.notification?.title || remoteMessage.data?.title;
        const body = remoteMessage.notification?.body || remoteMessage.data?.body;

        // If it HAS a notification object, the OS might show its own unbranded notification.
        // We only trigger Notifee here if it's a data-only branded message or as a fallback.
        // To avoid duplication, we check if this is one we should manually show.
        if (title || body) {
          const appIcon = Image.resolveAssetSource(require('../assets/app_icon.jpg'));
          
          let channelId = 'default';
          if (remoteMessage.data?.type === 'new_lead_message') {
            channelId = 'leads';
          } else if (remoteMessage.data?.type === 'video_reel') {
            channelId = 'video_reels';
          }
          
          await notifee.displayNotification({
            title: title as string,
            body: body as string,
            android: {
              channelId: channelId,
              importance: channelId === 'leads' ? AndroidImportance.HIGH : AndroidImportance.DEFAULT,
              smallIcon: 'ic_launcher',
              largeIcon: appIcon.uri,
              color: '#2C2F5A',
              pressAction: {
                id: 'default',
              },
            },
          });
        }
      });
  }
}

export const notificationService = new NotificationService();
