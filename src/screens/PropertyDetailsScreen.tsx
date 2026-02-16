import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  FlatList,
  Modal,
  TextInput,
  ActivityIndicator,
  Platform,
  Dimensions, // ✅ Added
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { apiService, Property, User } from '../utils/api';

type RouteParams = {
  PropertyDetails: {
    propertyId: string;
  };
};

const PropertyDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RouteParams, 'PropertyDetails'>>();
  const { propertyId } = route.params;
  const { isDarkMode } = useTheme();

  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editData, setEditData] = useState<Partial<Property>>({});
  const [validationErrors, setValidationErrors] = useState<{
    [key: string]: string;
  }>({});
  const [calculatedTotalPrice, setCalculatedTotalPrice] = useState<
    number | null
  >(null);
  const [uploadingImages, setUploadingImages] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const loadProperty = useCallback(async () => {
    try {
      const response = await apiService.getPropertyById(propertyId);
      setProperty(response.property);
    } catch (error) {
      console.error('Error loading property:', error);
      Alert.alert('Error', 'Failed to load property details');
    } finally {
      setLoading(false);
    }
  }, [propertyId]);

  const loadCurrentUser = useCallback(async () => {
    try {
      const response = await apiService.getProfile();
      setCurrentUser(response.user);
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  }, []);

  useEffect(() => {
    loadProperty();
    loadCurrentUser();
  }, [loadProperty, loadCurrentUser]);

  useEffect(() => {
    if (property?.images && property.images.length > 1) {
      const interval = setInterval(() => {
        setCurrentImageIndex(prevIndex => {
          const nextIndex = (prevIndex + 1) % property.images.length;
          flatListRef.current?.scrollToIndex({
            index: nextIndex,
            animated: true,
          });
          return nextIndex;
        });
      }, 2000);

      return () => clearInterval(interval);
    }
  }, [property?.images]);

  const openEditModal = useCallback(() => {
    if (property) {
      setEditData({
        images: property.images,
        pricePerSqft: property.pricePerSqft,
        totalPrice: property.totalPrice,
        bathrooms: property.bathrooms,
        features: property.features,
        amenities: property.amenities,
        mainImageIndex: property.mainImageIndex || 0,
      });
      if (property.area && property.pricePerSqft) {
        setCalculatedTotalPrice(property.area * property.pricePerSqft);
      } else {
        setCalculatedTotalPrice(null);
      }
      setValidationErrors({});
      setEditModalVisible(true);
    }
  }, [property]);

  const closeEditModal = useCallback(() => {
    setEditModalVisible(false);
    setEditData({});
    setValidationErrors({});
    setCalculatedTotalPrice(null);
    setUploadingImages(false);
  }, []);

  const validateForm = useCallback(() => {
    const errors: { [key: string]: string } = {};

    if (!editData.pricePerSqft || editData.pricePerSqft <= 0) {
      errors.pricePerSqft = 'Price per sqft must be greater than 0';
    }

    if (editData.totalPrice !== undefined && editData.totalPrice <= 0) {
      errors.totalPrice = 'Total price must be greater than 0';
    }

    if (
      editData.bathrooms !== undefined &&
      (editData.bathrooms < 0 || !Number.isInteger(editData.bathrooms))
    ) {
      errors.bathrooms = 'Bathrooms must be a non-negative integer';
    }

    if (!editData.images || editData.images.length < 3) {
      errors.images = 'At least 3 images are required';
    } else if (editData.images.length > 5) {
      errors.images = 'Maximum 5 images allowed';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  }, [editData]);

  const handleImagePick = useCallback(async () => {
    const options = {
      mediaType: 'photo' as const,
      includeBase64: false,
      maxHeight: 2000,
      maxWidth: 2000,
      quality: 0.8 as any,
      selectionLimit: Math.max(1, 5 - (editData.images?.length || 0)),
    };

    launchImageLibrary(options, async response => {
      if (response.didCancel) {
        return;
      }

      if (response.errorMessage) {
        Alert.alert('Error', response.errorMessage);
        return;
      }

      if (response.assets && response.assets.length > 0) {
        setUploadingImages(true);
        try {
          const newImageUrls = response.assets
            .map(asset => asset.uri)
            .filter(uri => uri) as string[];

          const currentImages = editData.images || [];
          const updatedImages = [...currentImages, ...newImageUrls];

          if (updatedImages.length > 5) {
            Alert.alert(
              'Limit Exceeded',
              'Maximum 5 images allowed. Some images were not added.',
            );
            return;
          }

          setEditData({ ...editData, images: updatedImages });
        } catch (error) {
          console.error('Error processing images:', error);
          Alert.alert('Error', 'Failed to process images');
        } finally {
          setUploadingImages(false);
        }
      }
    });
  }, [editData]);

  const handleSave = useCallback(async () => {
    if (!validateForm() || !property) return;

    setSaving(true);
    try {
      const updates = {
        images: editData.images,
        pricePerSqft: editData.pricePerSqft,
        totalPrice: editData.totalPrice,
        bathrooms: editData.bathrooms,
        features: editData.features,
        amenities: editData.amenities,
        mainImageIndex: editData.mainImageIndex,
      };

      await apiService.updateProperty(property.id, updates);
      await loadProperty();
      closeEditModal();
      Alert.alert('Success', 'Property updated successfully');
    } catch (error) {
      console.error('Error updating property:', error);
      Alert.alert('Error', 'Failed to update property');
    } finally {
      setSaving(false);
    }
  }, [editData, property, validateForm, loadProperty, closeEditModal]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'AVAILABLE':
        return '#10B981';
      case 'RESERVED':
        return '#F59E0B';
      case 'SOLD':
        return '#EF4444';
      case 'UNDER_MAINTENANCE':
        return '#94A3B8';
      default:
        return '#64748B';
    }
  };

  const renderImageItem = ({ item }: { item: string }) => {
    if (item && typeof item === 'string' && item.trim() !== '') {
      return (
        <Image
          key={item}
          source={{ uri: item }}
          style={styles.carouselImage}
          resizeMode="cover"
          onError={() => console.log('Image load error for:', item)}
        />
      );
    }
    return (
      <View style={styles.carouselImage}>
        <Text style={styles.imagePlaceholder}>🏠</Text>
      </View>
    );
  };

  const onScrollEnd = (event: any) => {
    const slideSize = event.nativeEvent.layoutMeasurement.width;
    const index = event.nativeEvent.contentOffset.x / slideSize;
    const roundIndex = Math.round(index);
    setCurrentImageIndex(roundIndex);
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
          Loading property details...
        </Text>
      </View>
    );
  }

  if (!property) {
    return (
      <View
        style={[
          styles.errorContainer,
          { backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF' },
        ]}
      >
        <Text
          style={[
            styles.errorText,
            { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
          ]}
        >
          Property not found
        </Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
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
      {/* Property Images */}
      <View style={styles.imageContainer}>
        {property.images && property.images.length > 0 ? (
          <>
            <FlatList
              ref={flatListRef}
              data={property.images}
              renderItem={renderImageItem}
              keyExtractor={(item, index) => index.toString()}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={onScrollEnd}
              style={styles.carousel}
            />
            {property.images.length > 1 && (
              <View style={styles.indicatorContainer}>
                {property.images.map((_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.indicator,
                      index === currentImageIndex && styles.activeIndicator,
                    ]}
                  />
                ))}
              </View>
            )}
          </>
        ) : (
          <View style={styles.mainImage}>
            <Text style={styles.imagePlaceholder}>📷</Text>
          </View>
        )}
        <View style={styles.statusBadge}>
          <Text
            style={[
              styles.statusText,
              { backgroundColor: getStatusColor(property.status) },
            ]}
          >
            {property.status.toLowerCase().replace('_', ' ')}
          </Text>
        </View>
      </View>

      {/* Property Info */}
      <View
        style={[
          styles.infoContainer,
          {
            backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
            borderRadius: 20,
            ...Platform.select({
              ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: isDarkMode ? 0.25 : 0.08,
                shadowRadius: 12,
              },
              android: {
                elevation: isDarkMode ? 6 : 3,
              },
            }),
          },
        ]}
      >
        <Text
          style={[styles.title, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}
        >
          {property.propertyType || 'Property'} in{' '}
          {property.location
            ? `${property.location.city}, ${property.location.state}`
            : 'Unknown Location'}
        </Text>

        {property.location?.address && (
          <Text
            style={[
              styles.address,
              { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
            ]}
          >
            📍 {property.location.address}
          </Text>
        )}

        <View style={styles.priceContainer}>
          <Text style={[styles.price, { color: '#FF6EC7' }]}>
            ₹{property.pricePerSqft?.toLocaleString()}/sqft
          </Text>
          {property.totalPrice && (
            <Text
              style={[
                styles.totalPrice,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Total: ₹{property.totalPrice.toLocaleString()}
            </Text>
          )}
        </View>

        {/* Key Details */}
        <View style={styles.detailsGrid}>
          {property.area && (
            <View style={styles.detailItem}>
              <Text
                style={[
                  styles.detailIcon,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                📐
              </Text>
              <Text
                style={[
                  styles.detailText,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                {property.area} sqft
              </Text>
            </View>
          )}
          {property.bedrooms && (
            <View style={styles.detailItem}>
              <Text
                style={[
                  styles.detailIcon,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                🛏️
              </Text>
              <Text
                style={[
                  styles.detailText,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                {property.bedrooms} bed
              </Text>
            </View>
          )}
          {property.bathrooms && (
            <View style={styles.detailItem}>
              <Text
                style={[
                  styles.detailIcon,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                🚿
              </Text>
              <Text
                style={[
                  styles.detailText,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                {property.bathrooms} bath
              </Text>
            </View>
          )}
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text
            style={[
              styles.sectionTitle,
              { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
            ]}
          >
            Description
          </Text>
          <Text
            style={[
              styles.description,
              { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
            ]}
          >
            {property.description}
          </Text>
        </View>

        {/* Features */}
        {property.features && property.features.length > 0 && (
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
              ]}
            >
              Features
            </Text>
            <View style={styles.featuresGrid}>
              {property.features.map((feature, index) => (
                <View key={index} style={styles.featureItem}>
                  <Text
                    style={[
                      styles.featureText,
                      { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                    ]}
                  >
                    ✓ {feature}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Amenities */}
        {property.amenities && property.amenities.length > 0 && (
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
              ]}
            >
              Amenities
            </Text>
            <View style={styles.amenitiesGrid}>
              {property.amenities.map((amenity, index) => (
                <View key={index} style={styles.amenityItem}>
                  <Text
                    style={[
                      styles.amenityText,
                      { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                    ]}
                  >
                    🏢 {amenity}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Contact Info */}
        <View style={styles.section}>
          <Text
            style={[
              styles.sectionTitle,
              { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
            ]}
          >
            Contact Information
          </Text>
          <Text
            style={[
              styles.contactInfo,
              { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
            ]}
          >
            {property.contactInfo}
          </Text>
        </View>

        {/* Agent Info */}
        {property.user && (
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
              ]}
            >
              Listed by
            </Text>
            <Text
              style={[
                styles.agentName,
                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
              ]}
            >
              {property.user.companyName}
            </Text>
            <Text
              style={[
                styles.agentUsername,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              @{property.user.username}
            </Text>
          </View>
        )}

        {/* Edit Button - Only show if user owns property */}
        {currentUser && property?.user?.id === currentUser.id && (
          <View style={styles.section}>
            <TouchableOpacity
              style={[styles.editButton, { backgroundColor: '#6C5CE7' }]}
              onPress={openEditModal}
            >
              <Text style={styles.editButtonText}>✏️ Edit Property</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Edit Modal */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closeEditModal}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
                borderRadius: 16,
              },
            ]}
          >
            <View
              style={[
                styles.modalHeader,
                {
                  borderBottomColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                },
              ]}
            >
              <Text
                style={[
                  styles.modalTitle,
                  { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                ]}
              >
                Edit Property
              </Text>
              <TouchableOpacity
                onPress={closeEditModal}
                style={styles.closeButton}
              >
                <Text
                  style={[
                    styles.closeButtonText,
                    { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                  ]}
                >
                  ×
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Price Fields */}
              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.formLabel,
                    { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                  ]}
                >
                  Price per Sqft *
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDarkMode ? '#2C2F5A' : '#FFFFFF',
                      borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                      color: isDarkMode ? '#FFFFFF' : '#1A1F71',
                    },
                  ]}
                  value={editData.pricePerSqft?.toString() || ''}
                  onChangeText={value => {
                    const pricePerSqft = parseFloat(value) || 0;
                    setEditData({ ...editData, pricePerSqft });
                    if (property?.area && pricePerSqft > 0) {
                      const calculated = property.area * pricePerSqft;
                      setCalculatedTotalPrice(calculated);
                      setEditData(prev => ({
                        ...prev,
                        totalPrice: calculated,
                      }));
                    }
                  }}
                  keyboardType="numeric"
                  placeholder="Enter price per sqft"
                  placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                />
                {validationErrors.pricePerSqft && (
                  <Text style={styles.modalErrorText}>
                    {validationErrors.pricePerSqft}
                  </Text>
                )}
              </View>

              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.formLabel,
                    { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                  ]}
                >
                  Total Price (Auto-calculated)
                </Text>
                <View
                  style={[
                    styles.calculatedPriceContainer,
                    {
                      backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF',
                      borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.calculatedPriceText,
                      { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                    ]}
                  >
                    ₹
                    {calculatedTotalPrice?.toLocaleString() ||
                      editData.totalPrice?.toLocaleString() ||
                      '0'}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.calculationNote,
                    { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                  ]}
                >
                  {property?.area
                    ? `Calculated: ${property.area} sqft × ₹${
                        editData.pricePerSqft || 0
                      }/sqft`
                    : 'Area not available for auto-calculation'}
                </Text>
              </View>

              {/* Conditional Fields */}
              {(property?.propertyType === 'APARTMENT' ||
                property?.propertyType === 'HOME') && (
                <>
                  <View style={styles.formGroup}>
                    <Text
                      style={[
                        styles.formLabel,
                        { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                      ]}
                    >
                      Bathrooms
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: isDarkMode ? '#2C2F5A' : '#FFFFFF',
                          borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                          color: isDarkMode ? '#FFFFFF' : '#1A1F71',
                        },
                      ]}
                      value={editData.bathrooms?.toString() || ''}
                      onChangeText={value =>
                        setEditData({
                          ...editData,
                          bathrooms: parseInt(value, 10) || 0,
                        })
                      } // ✅ radix 10
                      keyboardType="numeric"
                      placeholder="Enter number of bathrooms"
                      placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                    />
                    {validationErrors.bathrooms && (
                      <Text style={styles.modalErrorText}>
                        {validationErrors.bathrooms}
                      </Text>
                    )}
                  </View>

                  <View style={styles.formGroup}>
                    <Text
                      style={[
                        styles.formLabel,
                        { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                      ]}
                    >
                      Features (comma-separated)
                    </Text>
                    <TextInput
                      style={[
                        styles.textArea,
                        {
                          backgroundColor: isDarkMode ? '#2C2F5A' : '#FFFFFF',
                          borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                          color: isDarkMode ? '#FFFFFF' : '#1A1F71',
                        },
                      ]}
                      value={editData.features?.join(', ') || ''}
                      onChangeText={value =>
                        setEditData({
                          ...editData,
                          features: value
                            .split(',')
                            .map(f => f.trim())
                            .filter(f => f),
                        })
                      }
                      multiline
                      placeholder="Enter features separated by commas"
                      placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text
                      style={[
                        styles.formLabel,
                        { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                      ]}
                    >
                      Amenities (comma-separated)
                    </Text>
                    <TextInput
                      style={[
                        styles.textArea,
                        {
                          backgroundColor: isDarkMode ? '#2C2F5A' : '#FFFFFF',
                          borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                          color: isDarkMode ? '#FFFFFF' : '#1A1F71',
                        },
                      ]}
                      value={editData.amenities?.join(', ') || ''}
                      onChangeText={value =>
                        setEditData({
                          ...editData,
                          amenities: value
                            .split(',')
                            .map(a => a.trim())
                            .filter(a => a),
                        })
                      }
                      multiline
                      placeholder="Enter amenities separated by commas"
                      placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                    />
                  </View>
                </>
              )}

              {/* Images Section */}
              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.formLabel,
                    { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                  ]}
                >
                  Images ({editData.images?.length || 0}/5 - Min 3 required)
                </Text>

                {editData.images && editData.images.length > 0 && (
                  <View style={styles.imagesGrid}>
                    {editData.images.map((image, index) => (
                      <View key={index} style={styles.imageItem}>
                        <Image
                          source={{ uri: image }}
                          style={styles.thumbnailImage}
                          resizeMode="cover"
                        />
                        <TouchableOpacity
                          style={styles.removeImageButton}
                          onPress={() => {
                            const newImages = editData.images?.filter(
                              (_, i) => i !== index,
                            );
                            setEditData({ ...editData, images: newImages });
                          }}
                        >
                          <Text style={styles.removeImageText}>×</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}

                <TouchableOpacity
                  style={[
                    styles.addImageButton,
                    {
                      backgroundColor: '#6C5CE7',
                      opacity:
                        uploadingImages || (editData.images?.length || 0) >= 5
                          ? 0.6
                          : 1,
                    },
                  ]}
                  onPress={handleImagePick}
                  disabled={
                    uploadingImages || (editData.images?.length || 0) >= 5
                  }
                >
                  {uploadingImages ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.addImageText}>
                      📷 Add Images ({5 - (editData.images?.length || 0)}{' '}
                      remaining)
                    </Text>
                  )}
                </TouchableOpacity>

                {validationErrors.images && (
                  <Text style={styles.modalErrorText}>
                    {validationErrors.images}
                  </Text>
                )}
              </View>
            </ScrollView>

            <View
              style={[
                styles.modalFooter,
                {
                  borderTopColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.cancelButton,
                  {
                    backgroundColor: isDarkMode ? '#2C2F5A' : '#F1F5F9',
                  },
                ]}
                onPress={closeEditModal}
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
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.saveButton,
                  {
                    backgroundColor: saving ? '#9C94F0' : '#6C5CE7',
                  },
                ]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveButtonText}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

// ✅ All missing styles restored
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    marginBottom: 20,
    fontFamily: 'System',
  },
  modalErrorText: {
    color: '#EF4444',
    fontSize: 14,
    marginTop: 4,
    fontFamily: 'System',
  },
  backButton: {
    backgroundColor: '#6C5CE7',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'System',
  },
  imageContainer: {
    position: 'relative',
    backgroundColor: '#000',
  },
  mainImage: {
    height: 250,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholder: {
    fontSize: 60,
    color: '#B0B8D0',
  },
  statusBadge: {
    position: 'absolute',
    top: 15,
    right: 15,
    zIndex: 10,
  },
  statusText: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
    fontFamily: 'System',
  },
  // ✅ Restored missing carousel styles
  carousel: {
    height: 250,
  },
  carouselImage: {
    width: Dimensions.get('window').width,
    height: 250,
  },
  indicatorContainer: {
    position: 'absolute',
    bottom: 15,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    marginHorizontal: 4,
  },
  activeIndicator: {
    backgroundColor: '#FFFFFF',
  },
  infoContainer: {
    margin: 16,
    marginTop: -5,
    padding: 20,
    borderRadius: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 12,
    fontFamily: 'System',
  },
  address: {
    fontSize: 16,
    marginBottom: 15,
    fontFamily: 'System',
  },
  priceContainer: {
    marginBottom: 18,
  },
  price: {
    fontSize: 24,
    fontWeight: '800',
    fontFamily: 'System',
  },
  totalPrice: {
    fontSize: 16,
    marginTop: 6,
    fontFamily: 'System',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '50%',
    marginBottom: 10,
  },
  detailIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  detailText: {
    fontSize: 14,
    fontFamily: 'System',
  },
  section: {
    marginBottom: 22,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
    fontFamily: 'System',
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: 'System',
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  featureItem: {
    width: '50%',
    marginBottom: 8,
  },
  featureText: {
    fontSize: 14,
    fontFamily: 'System',
  },
  amenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  amenityItem: {
    width: '50%',
    marginBottom: 8,
  },
  amenityText: {
    fontSize: 14,
    fontFamily: 'System',
  },
  contactInfo: {
    fontSize: 16,
    fontFamily: 'System',
  },
  agentName: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  agentUsername: {
    fontSize: 14,
    fontFamily: 'System',
  },
  editButton: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  editButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    fontFamily: 'System',
  },
  closeButton: {
    padding: 5,
  },
  closeButtonText: {
    fontSize: 24,
    fontWeight: '300',
    fontFamily: 'System',
  },
  modalBody: {
    padding: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    fontFamily: 'System',
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    fontFamily: 'System',
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    minHeight: 80,
    textAlignVertical: 'top',
    fontFamily: 'System',
  },
  addImageButton: {
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  addImageText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'System',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    borderTopWidth: 1,
  },
  modalButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {},
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'System',
  },
  saveButton: {},
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'System',
  },
  imagesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  imageItem: {
    position: 'relative',
    margin: 5,
  },
  thumbnailImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#EF4444',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeImageText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  calculatedPriceContainer: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    justifyContent: 'center',
  },
  calculatedPriceText: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'System',
  },
  calculationNote: {
    fontSize: 12,
    marginTop: 4,
    fontFamily: 'System',
  },
});

export default PropertyDetailsScreen;
