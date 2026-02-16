import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { apiService, User } from '../utils/api';

const EditProfileScreen = () => {
  const navigation = useNavigation();
  const { isDarkMode } = useTheme();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    username: '',
    companyName: '',
    phoneNumber: '',
    companyAddress: {
      street: '',
      area: '',
      city: '',
      state: '',
      country: '',
      pincode: '',
    },
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const profile = await apiService.getProfile();
      const user = profile.user;
      setFormData({
        username: user.username || '',
        companyName: user.companyName || '',
        phoneNumber: user.phoneNumber || '',
        companyAddress: {
          street: user.companyAddress?.street || '',
          area: user.companyAddress?.area || '',
          city: user.companyAddress?.city || '',
          state: user.companyAddress?.state || '',
          country: user.companyAddress?.country || '',
          pincode: user.companyAddress?.pincode || '',
        },
      });
    } catch (error) {
      console.error('Error loading profile for editing:', error);
      Alert.alert('Error', 'Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    if (field.startsWith('companyAddress.')) {
      const addressField = field.split('.')[1];
      setFormData(prev => ({
        ...prev,
        companyAddress: {
          ...prev.companyAddress,
          [addressField]: value,
        },
      }));
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleSave = async () => {
    if (
      !formData.username.trim() ||
      !formData.companyName.trim() ||
      !formData.phoneNumber.trim()
    ) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setSaving(true);
    try {
      const updateData: Partial<User> = {
        username: formData.username.trim(),
        companyName: formData.companyName.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        companyAddress: {
          street: formData.companyAddress.street.trim() || undefined,
          area: formData.companyAddress.area.trim() || undefined,
          city: formData.companyAddress.city.trim(),
          state: formData.companyAddress.state.trim(),
          country: formData.companyAddress.country.trim(),
          pincode: formData.companyAddress.pincode.trim() || undefined,
        },
      };

      await apiService.updateProfile(updateData);
      Alert.alert('Success', 'Profile updated successfully', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error: any) {
      console.error('Error updating profile:', error);
      if (
        error.status === 409 &&
        error.message?.toLowerCase().includes('phone number already registered')
      ) {
        Alert.alert(
          'Phone Number Already Registered',
          'This phone number is already associated with an existing account. Please use a different phone number.',
          [{ text: 'OK' }],
        );
      } else {
        Alert.alert('Error', 'Failed to update profile. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View
        style={[
          styles.loadingContainer,
          { backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF' },
        ]}
      >
        <ActivityIndicator size="large" color="#6C5CE7" />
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
        <Text
          style={[
            styles.headerTitle,
            { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
          ]}
        >
          Edit Profile
        </Text>
        <Text
          style={[
            styles.headerSubtitle,
            { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
          ]}
        >
          Update your account information
        </Text>
      </View>

      <View style={styles.content}>
        {/* Basic Information */}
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
            Basic Information
          </Text>

          <View style={styles.inputGroup}>
            <Text
              style={[
                styles.label,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Username *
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
              value={formData.username}
              onChangeText={value => handleInputChange('username', value)}
              placeholder="Enter your username"
              placeholderTextColor={isDarkMode ? '#767FAB' : '#94A3B8'}
              selectionColor="#6C5CE7"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text
              style={[
                styles.label,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Company Name *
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
              value={formData.companyName}
              onChangeText={value => handleInputChange('companyName', value)}
              placeholder="Enter your company name"
              placeholderTextColor={isDarkMode ? '#767FAB' : '#94A3B8'}
              selectionColor="#6C5CE7"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text
              style={[
                styles.label,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Phone Number *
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
              value={formData.phoneNumber}
              onChangeText={value => handleInputChange('phoneNumber', value)}
              placeholder="Enter your phone number"
              placeholderTextColor={isDarkMode ? '#767FAB' : '#94A3B8'}
              selectionColor="#6C5CE7"
              keyboardType="phone-pad"
            />
          </View>
        </View>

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

          <View style={styles.inputGroup}>
            <Text
              style={[
                styles.label,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Street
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
              value={formData.companyAddress.street}
              onChangeText={value =>
                handleInputChange('companyAddress.street', value)
              }
              placeholder="Street address"
              placeholderTextColor={isDarkMode ? '#767FAB' : '#94A3B8'}
              selectionColor="#6C5CE7"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text
              style={[
                styles.label,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Area/Locality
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
              value={formData.companyAddress.area}
              onChangeText={value =>
                handleInputChange('companyAddress.area', value)
              }
              placeholder="Area or locality"
              placeholderTextColor={isDarkMode ? '#767FAB' : '#94A3B8'}
              selectionColor="#6C5CE7"
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text
                style={[
                  styles.label,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                City *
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
                value={formData.companyAddress.city}
                onChangeText={value =>
                  handleInputChange('companyAddress.city', value)
                }
                placeholder="City"
                placeholderTextColor={isDarkMode ? '#767FAB' : '#94A3B8'}
                selectionColor="#6C5CE7"
              />
            </View>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text
                style={[
                  styles.label,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                State *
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
                value={formData.companyAddress.state}
                onChangeText={value =>
                  handleInputChange('companyAddress.state', value)
                }
                placeholder="State"
                placeholderTextColor={isDarkMode ? '#767FAB' : '#94A3B8'}
                selectionColor="#6C5CE7"
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text
                style={[
                  styles.label,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                Country *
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
                value={formData.companyAddress.country}
                onChangeText={value =>
                  handleInputChange('companyAddress.country', value)
                }
                placeholder="Country"
                placeholderTextColor={isDarkMode ? '#767FAB' : '#94A3B8'}
                selectionColor="#6C5CE7"
              />
            </View>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text
                style={[
                  styles.label,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                Pincode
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
                value={formData.companyAddress.pincode}
                onChangeText={value =>
                  handleInputChange('companyAddress.pincode', value)
                }
                placeholder="Pincode"
                placeholderTextColor={isDarkMode ? '#767FAB' : '#94A3B8'}
                selectionColor="#6C5CE7"
                keyboardType="numeric"
              />
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[
              styles.saveButton,
              {
                backgroundColor: saving ? '#9C94F0' : '#6C5CE7',
                borderRadius: 16,
                ...Platform.select({
                  ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.15,
                    shadowRadius: 8,
                  },
                  android: {
                    elevation: 3,
                  },
                }),
              },
            ]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={styles.saveButtonText}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.cancelButton,
              {
                backgroundColor: isDarkMode ? '#2C2F5A' : '#F1F5F9',
                borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                borderRadius: 16,
              },
            ]}
            onPress={() => navigation.goBack()}
            disabled={saving}
          >
            <Text
              style={[
                styles.cancelButtonText,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Cancel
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
    marginTop: 10,
    fontSize: 16,
    fontFamily: 'System',
  },
  header: {
    marginTop: Platform.OS === 'ios' ? 50 : 30,
    padding: 20,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 6,
    fontFamily: 'System',
  },
  headerSubtitle: {
    fontSize: 16,
    fontFamily: 'System',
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
    marginBottom: 20,
    fontFamily: 'System',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
    fontFamily: 'System',
  },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    fontFamily: 'System',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfWidth: {
    width: '48%',
  },
  actions: {
    marginTop: 24,
    marginBottom: 40,
  },
  saveButton: {
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginBottom: 12,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  cancelButton: {
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
});

export default EditProfileScreen;
