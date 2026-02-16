import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  Modal,
  Platform,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { apiService, User } from '../utils/api';
import { launchImageLibrary } from 'react-native-image-picker';
import { ActionSheetIOS } from 'react-native';

const UsageItem = ({ label, used, limit, isDarkMode, isLast }: any) => {
  const percentage = Math.min(100, Math.round((used / limit) * 100)) || 0;
  const color = percentage > 90 ? '#EF4444' : percentage > 70 ? '#F59E0B' : '#6C5CE7';
  
  return (
    <View style={[styles.usageItem, !isLast && { borderBottomWidth: 1, borderBottomColor: isDarkMode ? '#4A4E7A' : '#EDF0F7' }]}>
      <View style={styles.usageHeader}>
        <Text style={[styles.usageLabel, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}>{label}</Text>
        <Text style={[styles.usageValue, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}>
          {used} / {limit}
        </Text>
      </View>
      <View style={[styles.progressBarContainer, { backgroundColor: isDarkMode ? '#2C2F5A' : '#F1F5F9' }]}>
        <View style={[styles.progressBar, { width: `${percentage}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
};

const ProfileScreen = () => {
  const navigation = useNavigation();
  const { logoutUser, isGuest } = useAuth();
  const { isDarkMode } = useTheme();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [usage, setUsage] = useState<any>(null);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, []),
  );

  const loadProfile = async () => {
    try {
      const [profile, usageData] = await Promise.all([
        apiService.getProfile(),
        apiService.getSubscriptionUsage().catch(() => null)
      ]);
      setUser(profile.user);
      if (usageData) {
        setUsage(usageData.usage);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      Alert.alert('Error', 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            await logoutUser();
          } catch (error) {
            console.error('Error logging out:', error);
          }
        },
      },
    ]);
  };

  const handleAvatarPress = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: user?.profileImage
            ? ['View Image', 'Change Image', 'Cancel']
            : ['Add Image', 'Cancel'],
          cancelButtonIndex: user?.profileImage ? 2 : 1,
          destructiveButtonIndex: undefined,
        },
        buttonIndex => {
          if (user?.profileImage) {
            if (buttonIndex === 0) {
              setShowImageModal(true);
            } else if (buttonIndex === 1) {
              handleImagePick();
            }
          } else {
            if (buttonIndex === 0) {
              handleImagePick();
            }
          }
        },
      );
    } else {
      const options = user?.profileImage
        ? ['View Image', 'Change Image', 'Cancel']
        : ['Add Image', 'Cancel'];

      Alert.alert(
        'Profile Image',
        'Choose an action',
        options.map((option, index) => ({
          text: option,
          onPress: () => {
            if (user?.profileImage) {
              if (index === 0) setShowImageModal(true);
              else if (index === 1) handleImagePick();
            } else {
              if (index === 0) handleImagePick();
            }
          },
          style: option === 'Cancel' ? 'cancel' : 'default',
        })),
      );
    }
  };

  const handleImagePick = async () => {
    const options = {
      mediaType: 'photo' as const,
      includeBase64: true,
      maxHeight: 800,
      maxWidth: 800,
      quality: 0.8 as any,
    };

    launchImageLibrary(options, async response => {
      if (response.didCancel) {
        return;
      }

      if (response.errorMessage) {
        Alert.alert('Error', 'Failed to pick image');
        return;
      }

      if (response.assets && response.assets[0]) {
        const asset = response.assets[0];
        setUploadingImage(true);

        try {
          let base64Data = asset.base64;

          if (!base64Data && asset.uri) {
            base64Data = asset.uri;
          }

          if (!base64Data) {
            Alert.alert('Error', 'Failed to process image');
            return;
          }

          const updateData = {
            profileImage: base64Data.startsWith('data:')
              ? base64Data
              : `data:${asset.type};base64,${base64Data}`,
          };

          await apiService.updateProfile(updateData as any);
          setUser(prev => (prev ? { ...prev, ...updateData } : null));
          Alert.alert('Success', 'Profile image updated successfully');
        } catch (error) {
          console.error('Error updating profile image:', error);
          Alert.alert('Error', 'Failed to update profile image');
        } finally {
          setUploadingImage(false);
        }
      }
    });
  };

  if (loading) {
    return (
      <View
        style={[
          styles.loadingContainer,
          { backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF' },
        ]}
      >
        <Text
          style={[
            styles.loadingText,
            { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
          ]}
        >
          Loading profile...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF' },
      ]}
    >
      <View
        style={[
          styles.header,
          {
            backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
            borderBottomColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
          },
        ]}
      >
        <TouchableOpacity
          style={styles.avatarContainer}
          onPress={handleAvatarPress}
          disabled={uploadingImage}
        >
          {user?.profileImage ? (
            <Image source={{ uri: user.profileImage }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, { backgroundColor: '#6C5CE7' }]}>
              <Text style={styles.avatarText}>
                {user?.email?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
          )}
          <View
            style={[
              styles.plusIconContainer,
              { backgroundColor: '#6C5CE7', borderColor: '#FFFFFF' },
            ]}
          >
            <Text style={styles.plusIconText}>+</Text>
          </View>
          {uploadingImage && (
            <View style={styles.uploadingOverlay}>
              <Text style={styles.uploadingText}>Uploading...</Text>
            </View>
          )}
        </TouchableOpacity>
        <Text
          style={[
            styles.username,
            { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
          ]}
        >
          {user?.username} {isGuest && <Text style={styles.guestBadge}>(Guest Mode)</Text>}
        </Text>
        <Text
          style={[
            styles.company,
            { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
          ]}
        >
          {user?.companyName}
        </Text>

        <TouchableOpacity
          style={[
            styles.editButton,
            {
              backgroundColor: '#6C5CE7',
              ...Platform.select({
                ios: {
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.15,
                  shadowRadius: 6,
                },
                android: {
                  elevation: 3,
                },
              }),
            },
          ]}
          onPress={() => (navigation as any).navigate('EditProfile')}
        >
          <Text style={styles.editButtonText}>Edit Profile</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={showImageModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowImageModal(false)}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowImageModal(false)}
          >
            <View style={styles.modalContent}>
              {user?.profileImage && (
                <Image
                  source={{ uri: user.profileImage }}
                  style={styles.modalImage}
                  resizeMode="contain"
                />
              )}
            </View>
          </TouchableOpacity>
        </View>
      </Modal>

      <View style={styles.content}>
        {/* Account Information */}
        <View
          style={[
            styles.section,
            {
              backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
              borderRadius: 20,
              ...Platform.select({
                ios: {
                  shadowColor: isDarkMode ? '#000' : '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: isDarkMode ? 0.25 : 0.05,
                  shadowRadius: 12,
                },
                android: {
                  elevation: isDarkMode ? 4 : 2,
                },
              }),
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
            ]}
          >
            Account Information
          </Text>
          <View
            style={[
              styles.infoItem,
              { borderBottomColor: isDarkMode ? '#4A4E7A' : '#EDF0F7' },
            ]}
          >
            <Text
              style={[
                styles.label,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Email:
            </Text>
            <Text
              style={[
                styles.value,
                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
              ]}
            >
              {user?.email}
            </Text>
          </View>
          <View
            style={[
              styles.infoItem,
              { borderBottomColor: isDarkMode ? '#4A4E7A' : '#EDF0F7' },
            ]}
          >
            <Text
              style={[
                styles.label,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Phone:
            </Text>
            <Text
              style={[
                styles.value,
                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
              ]}
            >
              {user?.phoneNumber}
            </Text>
          </View>
          <View
            style={[
              styles.infoItem,
              { borderBottomColor: isDarkMode ? '#4A4E7A' : '#EDF0F7' },
            ]}
          >
            <Text
              style={[
                styles.label,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Company:
            </Text>
            <Text
              style={[
                styles.value,
                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
              ]}
            >
              {user?.companyName}
            </Text>
          </View>
          <View
            style={[
              styles.infoItem,
              { borderBottomWidth: 0 }, // last item
            ]}
          >
            <Text
              style={[
                styles.label,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Member since:
            </Text>
            <Text
              style={[
                styles.value,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              {user?.createdAt
                ? new Date(user.createdAt).toLocaleDateString()
                : 'N/A'}
            </Text>
          </View>
        </View>

        {/* Plan Usage Dashboard */}
        {usage && (
          <View
            style={[
              styles.section,
              {
                backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
                borderRadius: 20,
              },
            ]}
          >
            <Text
              style={[
                styles.sectionTitle,
                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
              ]}
            >
              Plan Usage
            </Text>
            
            <UsageItem 
              label="Properties" 
              used={usage.properties.used} 
              limit={usage.properties.limit} 
              isDarkMode={isDarkMode}
            />
            <UsageItem 
              label="Leads" 
              used={usage.leads.used} 
              limit={usage.leads.limit} 
              isDarkMode={isDarkMode}
            />
            <UsageItem 
              label="Video Reels" 
              used={usage.videoReels.used} 
              limit={usage.videoReels.limit} 
              isDarkMode={isDarkMode}
            />
            <UsageItem 
              label="Schedules" 
              used={usage.schedules.used} 
              limit={usage.schedules.limit} 
              isDarkMode={isDarkMode}
              isLast={true}
            />

            <TouchableOpacity 
              style={styles.upgradeBanner}
              onPress={() => (navigation as any).navigate('SubscriptionPlans')}
            >
              <Text style={styles.upgradeBannerText}>
                Need more? Upgrade your plan
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Company Address */}
        <View
          style={[
            styles.section,
            {
              backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
              borderRadius: 20,
              ...Platform.select({
                ios: {
                  shadowColor: isDarkMode ? '#000' : '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: isDarkMode ? 0.25 : 0.05,
                  shadowRadius: 12,
                },
                android: {
                  elevation: isDarkMode ? 4 : 2,
                },
              }),
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
            ]}
          >
            Company Address
          </Text>
          {user?.companyAddress ? (
            <View
              style={[
                styles.addressContainer,
                {
                  backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF',
                },
              ]}
            >
              {user.companyAddress.street && (
                <Text
                  style={[
                    styles.addressLine,
                    { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                  ]}
                >
                  {user.companyAddress.street}
                </Text>
              )}
              {user.companyAddress.area && (
                <Text
                  style={[
                    styles.addressLine,
                    { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                  ]}
                >
                  {user.companyAddress.area}
                </Text>
              )}
              <Text
                style={[
                  styles.addressLine,
                  { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                ]}
              >
                {user.companyAddress.city}, {user.companyAddress.state}
              </Text>
              <Text
                style={[
                  styles.addressLine,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                {user.companyAddress.country} - {user.companyAddress.pincode}
              </Text>
            </View>
          ) : (
            <Text
              style={[
                styles.noAddressText,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              No company address set
            </Text>
          )}
        </View>

        {/* Subscription */}
        <View
          style={[
            styles.section,
            {
              backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
              borderRadius: 20,
              ...Platform.select({
                ios: {
                  shadowColor: isDarkMode ? '#000' : '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: isDarkMode ? 0.25 : 0.05,
                  shadowRadius: 12,
                },
                android: {
                  elevation: isDarkMode ? 4 : 2,
                },
              }),
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
            ]}
          >
            Subscription
          </Text>
          <TouchableOpacity
            style={[
              styles.infoItem,
              { borderBottomColor: isDarkMode ? '#4A4E7A' : '#EDF0F7' },
            ]}
            onPress={() =>
              (navigation as any).navigate('SubscriptionDetails', {
                subscription: null,
              })
            }
          >
            <Text
              style={[
                styles.label,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Current Plan:
            </Text>
            <View style={styles.statusContainer}>
              <Text
                style={[
                  styles.value,
                  { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                ]}
              >
                View Details
              </Text>
              <Text
                style={[
                  styles.tapHint,
                  { color: isDarkMode ? '#94A3B8' : '#94A3B8' },
                ]}
              >
                Tap to view
              </Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.infoItem, { borderBottomWidth: 0 }]}
            onPress={() => (navigation as any).navigate('SubscriptionPlans')}
          >
            <Text
              style={[
                styles.label,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Subscription Plans:
            </Text>
            <View style={styles.statusContainer}>
              <Text
                style={[
                  styles.value,
                  { color: isDarkMode ? '#FF6EC7' : '#FF6EC7' }, // ✅ magenta accent
                ]}
              >
                View Plans
              </Text>
              <Text
                style={[
                  styles.tapHint,
                  { color: isDarkMode ? '#94A3B8' : '#94A3B8' },
                ]}
              >
                Tap to upgrade
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Feedback */}
        <View
          style={[
            styles.section,
            {
              backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
              borderRadius: 20,
              ...Platform.select({
                ios: {
                  shadowColor: isDarkMode ? '#000' : '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: isDarkMode ? 0.25 : 0.05,
                  shadowRadius: 12,
                },
                android: {
                  elevation: isDarkMode ? 4 : 2,
                },
              }),
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
            ]}
          >
            Feedback
          </Text>
          <TouchableOpacity
            style={[styles.infoItem, { borderBottomWidth: 0 }]}
            onPress={() => (navigation as any).navigate('Feedback')}
          >
            <Text
              style={[
                styles.label,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Share Feedback:
            </Text>
            <View style={styles.statusContainer}>
              <Text
                style={[
                  styles.value,
                  { color: isDarkMode ? '#10B981' : '#10B981' }, // ✅ green accent
                ]}
              >
                Rate & Suggest
              </Text>
              <Text
                style={[
                  styles.tapHint,
                  { color: isDarkMode ? '#94A3B8' : '#94A3B8' },
                ]}
              >
                Tap to provide feedback
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Earn & Refer */}
        <View
          style={[
            styles.section,
            {
              backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
              borderRadius: 20,
              ...Platform.select({
                ios: {
                  shadowColor: isDarkMode ? '#000' : '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: isDarkMode ? 0.25 : 0.05,
                  shadowRadius: 12,
                },
                android: {
                  elevation: isDarkMode ? 4 : 2,
                },
              }),
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
            ]}
          >
            Refer & Earn
          </Text>
          <TouchableOpacity
            style={[styles.infoItem, { borderBottomWidth: 0 }]}
            onPress={() => (navigation as any).navigate('ReferralScreen')}
          >
            <Text
              style={[
                styles.label,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Referal:
            </Text>
            <View style={styles.statusContainer}>
              <Text
                style={[
                  styles.value,
                  { color: isDarkMode ? '#4CE8E8' : '#4CE8E8' }, // ✅ cyan accent
                ]}
              >
                View Referral
              </Text>
              <Text
                style={[
                  styles.tapHint,
                  { color: isDarkMode ? '#94A3B8' : '#94A3B8' },
                ]}
              >
                Tap to earn credits
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.infoItem, { borderBottomWidth: 0 }]}
            onPress={() => (navigation as any).navigate('PartnerDashboard')}
          >
            <Text
              style={[
                styles.label,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Earnings:
            </Text>
            <View style={styles.statusContainer}>
              <Text
                style={[
                  styles.value,
                  { color: isDarkMode ? '#4CAF50' : '#4CAF50' },
                ]}
              >
                View Earnings
              </Text>
              <Text
                style={[
                  styles.tapHint,
                  { color: isDarkMode ? '#94A3B8' : '#94A3B8' },
                ]}
              >
                Manage payouts
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              {
                backgroundColor: '#EF4444',
                borderRadius: 16,
                ...Platform.select({
                  ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.1,
                    shadowRadius: 8,
                  },
                  android: {
                    elevation: 3,
                  },
                }),
              },
            ]}
            onPress={handleLogout}
          >
            <Text style={[styles.actionButtonText, { color: '#FFFFFF' }]}>
              Logout
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    fontFamily: 'System',
  },
  header: {
    marginTop: Platform.OS === 'ios' ? 50 : 30,
    padding: 30,
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 15,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  plusIconContainer: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadingText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'System',
  },
  avatarText: {
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: '800',
    fontFamily: 'System',
  },
  username: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 5,
    fontFamily: 'System',
  },
  company: {
    fontSize: 16,
    fontFamily: 'System',
  },
  guestBadge: {
    fontSize: 14,
    color: '#FF6EC7',
    fontWeight: '600',
  },
  content: {
    padding: 16,
  },
  section: {
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
    fontFamily: 'System',
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'System',
  },
  value: {
    fontSize: 14,
    fontFamily: 'System',
  },
  actions: {
    marginTop: 24,
  },
  actionButton: {
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 17,
    fontWeight: '700',
    fontFamily: 'System',
  },
  usageItem: {
    paddingVertical: 12,
  },
  usageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  usageLabel: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'System',
  },
  usageValue: {
    fontSize: 14,
    fontWeight: '700',
    fontFamily: 'System',
  },
  progressBarContainer: {
    height: 8,
    borderRadius: 4,
    width: '100%',
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  upgradeBanner: {
    marginTop: 16,
    backgroundColor: 'rgba(108, 92, 231, 0.1)',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(108, 92, 231, 0.2)',
  },
  upgradeBannerText: {
    color: '#6C5CE7',
    fontWeight: '700',
    fontSize: 13,
    fontFamily: 'System',
  },
  addressContainer: {
    padding: 16,
    borderRadius: 16,
  },
  addressLine: {
    fontSize: 14,
    marginBottom: 4,
    fontFamily: 'System',
  },
  noAddressText: {
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
    padding: 20,
    fontFamily: 'System',
  },
  statusContainer: {
    alignItems: 'flex-end',
  },
  tapHint: {
    fontSize: 10,
    marginTop: 2,
    fontFamily: 'System',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    maxWidth: '90%',
    maxHeight: '80%',
  },
  modalImage: {
    width: 300,
    height: 300,
    borderRadius: 12,
  },
  editButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 16,
    marginTop: 12,
    alignSelf: 'center',
    alignItems: 'center',
  },
  editButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: 'System',
  },
  plusIconText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    fontFamily: 'System',
  },
});

export default ProfileScreen;
