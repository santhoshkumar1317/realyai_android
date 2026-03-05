import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
  FlatList,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
  PermissionsAndroid,
  Dimensions,
  SafeAreaView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { launchImageLibrary } from 'react-native-image-picker';
import { useTheme } from '../context/ThemeContext';
import { apiService } from '../utils/api';
import { MapPin, Close, UploadCloud, ArrowRight } from '../components/icons';

interface CityData {
  id: number;
  name: string;
  country: string;
  region: string;
  latitude: number;
  longitude: number;
}

interface LocationData {
  street?: string;
  area?: string;
  city: string;
  state: string;
  country: string;
  postalCode?: string;
  latitude: number;
  longitude: number;
  formattedAddress?: string;
  address?: string;
}

const AddEditPropertyScreen = () => {
  const navigation = useNavigation();
  const { isDarkMode } = useTheme();
  const screenWidth = Dimensions.get('window').width;
  const isNarrow = screenWidth < 380;

  // 🔹 Theme Colors (Matching Dashboard)
  const bgColor = isDarkMode ? '#1A1B2E' : '#F8FAFF';
  const cardBg = isDarkMode ? '#24274A' : '#FFFFFF';
  const border = isDarkMode ? '#4A4E7A' : '#EDF0F7';
  const textPrimary = isDarkMode ? '#FFFFFF' : '#1A1F71';
  const textMuted = isDarkMode ? '#B0B8D0' : '#5C668C';
  const primary = '#6C5CE7';

  // --- Main Form State ---
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    description: '',
    pricePerSqft: '',
    locationId: '',
    contactInfo: '',
    propertyType: '',
    area: '',
    bedrooms: '',
    bathrooms: '',
    features: '',
    amenities: '',
  });
  const [selectedImages, setSelectedImages] = useState<any[]>([]);
  const [imageProcessing, setImageProcessing] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  // --- Location Picker State (formerly LocationPicker.tsx) ---
  const [locationStep, setLocationStep] = useState<
    'city' | 'manual' | 'town_area' | 'mark_location' | 'street_pincode'
  >('city');
  const [cityQuery, setCityQuery] = useState('');
  const [citySuggestions, setCitySuggestions] = useState<CityData[]>([]);
  const [selectedCity, setSelectedCity] = useState<CityData | null>(null);
  const [townArea, setTownArea] = useState('');
  const [streetName, setStreetName] = useState('');
  const [pincode, setPincode] = useState('');
  const [currentLocation, setCurrentLocation] = useState<{
    latitude: number;
    longitude: number;
  }>({ latitude: 28.6139, longitude: 77.209 }); // Default to New Delhi
  const [cityLocation, setCityLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [tempMarkerPosition, setTempMarkerPosition] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [selectedLocationDisplay, setSelectedLocationDisplay] = useState<LocationData | null>(null);
  const mapRef = useRef<MapView>(null);
  // Refs used to synchronously clear bad autofill values at the native layer
  const areaInputRef = useRef<TextInput>(null);
  const priceInputRef = useRef<TextInput>(null);

  const propertyTypes = [
    { label: 'Land/Plot', value: 'LAND' },
    { label: 'Apartment', value: 'APARTMENT' },
    { label: 'House', value: 'HOUSE' },
    { label: 'Commercial', value: 'COMMERCIAL' },
  ];

  // --- Location Logic ---

  const fetchCitySuggestions = async (query: string): Promise<CityData[]> => {
    if (query.length < 2) return [];
    try {
      const response = await apiService.searchCities(query);
      return (
        response.data?.map((city: any) => ({
          id: city.id,
          name: city.name,
          country: city.country,
          region: city.region,
          latitude: city.latitude,
          longitude: city.longitude,
        })) || []
      );
    } catch (error) {
      console.error('City search error:', error);
      return [];
    }
  };

  const requestLocationPermission = useCallback(async () => {
    if (Platform.OS === 'android') {
      try {
        await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message:
              'This app needs access to your location to show your current position on the map.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
      } catch (err) {
        console.warn(err);
      }
    }
  }, []);

  useEffect(() => {
    if (currentStep === 2 && locationStep === 'mark_location') {
      requestLocationPermission();
    }
  }, [currentStep, locationStep, requestLocationPermission]);

  // Back confirmation handler
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      // If we haven't started or are loading/saving, don't show prompt
      if (loading || hasSubmitted || !formData.propertyType) {
        return;
      }

      // Prevent default behavior of leaving the screen
      e.preventDefault();

      // Prompt the user before leaving the screen
      Alert.alert(
        'Discard Changes?',
        'You have unsaved changes. Are you sure you want to discard them and leave?',
        [
          { text: "Don't leave", style: 'cancel', onPress: () => {} },
          {
            text: 'Discard',
            style: 'destructive',
            // If the user confirmed, then we should continue the action that triggered the alert
            onPress: () => navigation.dispatch(e.data.action),
          },
        ]
      );
    });

    return unsubscribe;
  }, [navigation, loading, formData.propertyType]);

  useEffect(() => {
    if (locationStep === 'mark_location' && mapRef.current) {
      const target = cityLocation || currentLocation;
      console.log('Map Animation triggering for:', target);
      mapRef.current.animateToRegion(
        { 
          latitude: target.latitude,
          longitude: target.longitude,
          latitudeDelta: 0.002, 
          longitudeDelta: 0.002 
        },
        1000,
      );
    }
  }, [cityLocation, locationStep, currentLocation]);

  useEffect(() => {
    const searchCities = async () => {
      if (cityQuery.length >= 2) {
        setLocationLoading(true);
        const suggestions = await fetchCitySuggestions(cityQuery);
        setCitySuggestions(suggestions);
        setLocationLoading(false);
      } else {
        setCitySuggestions([]);
      }
    };
    const timer = setTimeout(searchCities, 300);
    return () => clearTimeout(timer);
  }, [cityQuery]);

  const handleCitySelect = (city: CityData) => {
    setSelectedCity(city);
    setCityLocation({ latitude: city.latitude, longitude: city.longitude });
    setCurrentLocation({ latitude: city.latitude, longitude: city.longitude });
    setTempMarkerPosition({
      latitude: city.latitude,
      longitude: city.longitude,
    });
    setLocationStep('town_area');
  };

  const handleManualCityEntry = () => {
    if (!cityQuery.trim()) {
      Alert.alert('Error', 'Please enter city name');
      return;
    }
    const dummyCity: CityData = {
      id: 0,
      name: cityQuery,
      country: 'India',
      region: 'Unknown',
      latitude: 20.5937, // Default fallback
      longitude: 78.9629,
    };
    handleCitySelect(dummyCity);
  };

  const handleTownAreaSubmit = async () => {
    if (!townArea.trim()) {
      Alert.alert('Error', 'Please enter town/area name');
      return;
    }

    if (selectedCity) {
      setLocationLoading(true);
      let geocodeResult = null;
      try {
        // --- Strategy 1: Full Query ---
        const region = (selectedCity.region && selectedCity.region !== 'Unknown') ? `${selectedCity.region}, ` : '';
        const fullQuery = `${townArea}, ${selectedCity.name}, ${region}${selectedCity.country}`;
        
        console.log('[Geocoding] Attempt 1 (Full):', fullQuery);
        geocodeResult = await apiService.geocodeAddress(fullQuery);
        
        // --- Strategy 2: Simplified (Town + City) if Attempt 1 fails ---
        if (!geocodeResult) {
          const simpleQuery = `${townArea}, ${selectedCity.name}, ${selectedCity.country}`;
          console.log('[Geocoding] Attempt 2 (Simple):', simpleQuery);
          geocodeResult = await apiService.geocodeAddress(simpleQuery);
        }

        console.log('[Geocoding] Final Result:', geocodeResult ? 'Success' : 'Not Found');
        
        if (geocodeResult && mapRef.current) {
          setCityLocation({
            latitude: geocodeResult.latitude,
            longitude: geocodeResult.longitude,
          });
          setTempMarkerPosition({
            latitude: geocodeResult.latitude,
            longitude: geocodeResult.longitude,
          });
          
          // Explicitly animate to the found area with 0.002 zoom
          mapRef.current.animateToRegion({
            latitude: geocodeResult.latitude,
            longitude: geocodeResult.longitude,
            latitudeDelta: 0.002,
            longitudeDelta: 0.002,
          }, 1000);
        }
        // No alert if geocodeResult is null, as requested.
      } catch (error) {
        console.log('[Geocoding] Error during town lookup:', error);
      } finally {
        setLocationLoading(false);
        setLocationStep('mark_location');
      }
    } else {
      setLocationStep('mark_location');
    }
  };

  const handleMapPress = (event: any) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setTempMarkerPosition({ latitude, longitude });
  };

  const handleStreetPincodeSubmit = async () => {
    if (!streetName.trim()) {
      Alert.alert('Error', 'Please enter street name');
      return;
    }
    if (!pincode.trim() || pincode.length !== 6) {
      Alert.alert('Error', 'Please enter a valid 6-digit PIN code');
      return;
    }
    if (selectedCity && tempMarkerPosition) {
      const formattedAddress = `${streetName}, ${townArea}, ${selectedCity.name}, ${selectedCity.region} ${pincode}, ${selectedCity.country}`;
      const locationData: LocationData = {
        street: streetName,
        area: townArea,
        city: selectedCity.name,
        state: selectedCity.region,
        country: selectedCity.country,
        postalCode: pincode,
        latitude: tempMarkerPosition.latitude,
        longitude: tempMarkerPosition.longitude,
        address: formattedAddress,
        formattedAddress,
      };

      // Create Location API Call
      try {
          const response = await apiService.createLocation(locationData);
          setFormData(prev => ({ ...prev, locationId: response.location.id }));
          setSelectedLocationDisplay(locationData);
      } catch (error: any) {
          console.error('Error saving location:', error);
          if (error.response?.status === 403) {
            const err = error.response.data;
            const upgradeRequired = err.upgradeRequired;
            
            const isExpired = err.isExpired || false;
            const isFree = err.currentPlan === 'Free';
            Alert.alert(
              isExpired ? 'Subscription Expired. Update Now.' : (isFree ? 'Subscribe Now for this feature' : 'Location Limit Reached'),
              err.error || `You've reached the maximum number of locations for your plan.`,
              isExpired ? [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Update',
                  onPress: () => navigation.navigate('SubscriptionPlans' as never),
                },
              ] : [{ text: 'OK', style: 'cancel' }]
            );
          } else {
            Alert.alert('Error', 'Failed to save location.');
          }
      }
    }
  };

  const resetLocationPicker = () => {
      setSelectedLocationDisplay(null);
      setFormData(prev => ({ ...prev, locationId: '' }));
      setLocationStep('city');
      setCityQuery('');
      setCitySuggestions([]);
      setSelectedCity(null);
      setTownArea('');
      setStreetName('');
      setPincode('');
      setTempMarkerPosition(null);
  };

  // --- Main Form Logic ---

  const handleInputChange = (field: string, value: string) => {
  // For numeric-only fields, strip non-numeric chars and enforce
  // a max length so Android autofill can never fill them with a
  // phone number (the root cause of the cross-field autofill bug).
  const numericFields: Record<string, number> = {
    area: 6,          // sqft: up to 999,999
    pricePerSqft: 7,  // ₹ per sqft: up to 9,999,999
    bedrooms: 2,
    bathrooms: 2,
  };
  if (numericFields[field] !== undefined) {
    const cleaned = value.replace(/[^0-9]/g, '').slice(0, numericFields[field]);
    setFormData(prev => ({ ...prev, [field]: cleaned }));
    return;
  }
  setFormData(prev => ({ ...prev, [field]: value }));
};

  const calculateTotalPrice = () => {
    const area = parseFloat(formData.area);
    const pricePerSqft = parseFloat(formData.pricePerSqft);
    if (!isNaN(area) && !isNaN(pricePerSqft)) {
      return (area * pricePerSqft).toString();
    }
    return '';
  };

  const handleImageSelect = () => {
    const minPhotos = 2;
    const maxPhotos = 3;
    const options = {
      mediaType: 'photo' as const,
      includeBase64: true,
      maxHeight: 1200,
      maxWidth: 1600,
      selectionLimit: maxPhotos,
    };

    setImageProcessing(true);
    launchImageLibrary(options, response => {
      setImageProcessing(false);
      if (response.didCancel) return;
      if (response.errorMessage) {
        Alert.alert('Error', 'Failed to select images.');
        return;
      }
      if (response.assets && response.assets.length > 0) {
        const validImages = response.assets.filter(
          asset => asset.base64 && asset.type && asset.uri,
        );
        if (validImages.length < minPhotos) {
          Alert.alert(
            'Insufficient Photos',
            `Please select at least ${minPhotos} valid photos.`,
          );
          return;
        }
        if (validImages.length > maxPhotos) {
          Alert.alert(
            'Too Many Photos',
            `You can upload a maximum of ${maxPhotos} photos.`,
          );
          return;
        }
        setSelectedImages(validImages);
      } else {
        Alert.alert('Error', 'No images selected.');
      }
    });
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, 4));
    } else {
      let missingFields = '';
      switch (currentStep) {
        case 1: missingFields = 'Please select a property type.'; break;
        case 2: missingFields = 'Please complete the location details.'; break;
        case 3: missingFields = 'Please enter Area, Price per sqft, and Contact Info.'; break;
        case 4: missingFields = 'Please select 2 or 3 photos.'; break;
      }
      Alert.alert('Incomplete Section', missingFields);
    }
  };
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  const validateStep = (step: number) => {
    switch (step) {
      case 1:
        return !!formData.propertyType;
      case 2:
        return !!formData.locationId;
      case 3:
        return !!(
          formData.pricePerSqft &&
          formData.contactInfo &&
          formData.area
        );
      case 4: {
        return selectedImages.length >= 2 && selectedImages.length <= 3;
      }
      default:
        return false;
    }
  };

  const handleSubmit = async () => {
    if (
      !formData.description ||
      !formData.pricePerSqft ||
      !formData.locationId ||
      !formData.contactInfo ||
      !formData.area
    ) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const propertyData = {
        ...formData,
        pricePerSqft: parseFloat(formData.pricePerSqft),
        totalPrice: calculateTotalPrice()
          ? parseFloat(calculateTotalPrice())
          : undefined,
        area: formData.area ? parseFloat(formData.area) : undefined,
        bedrooms: formData.bedrooms
          ? parseInt(formData.bedrooms, 10)
          : undefined,
        bathrooms: formData.bathrooms
          ? parseInt(formData.bathrooms, 10)
          : undefined,
        features: formData.features
          ? formData.features.split(',').map(f => f.trim())
          : undefined,
        amenities: formData.amenities
          ? formData.amenities.split(',').map(a => a.trim())
          : undefined,
        images: selectedImages
          .filter(img => img.base64 && img.type)
          .map(img => `data:${img.type};base64,${img.base64}`),
      };

      await apiService.createProperty(propertyData);
      setHasSubmitted(true);

      Alert.alert('Success', 'Property created successfully', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error: any) {
      console.error('Error:', error);
      if (
        error.response?.status === 403 &&
        error.response?.data?.upgradeRequired
      ) {
        const err = error.response.data;
        const isExpired = err.isExpired || false;
        const isFree = err.currentPlan === 'Free';
        Alert.alert(
          isExpired
            ? 'Subscription Expired'
            : isFree
            ? 'Subscribe to Add More Properties'
            : 'Property Limit Reached',
          err.error || `You've reached your property limit on the ${err.currentPlan} plan (${err.currentCount}/${err.currentLimit}).`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: isExpired ? 'Renew' : 'Upgrade',
              onPress: () => navigation.navigate('SubscriptionPlans' as never),
            },
          ]
        );
      } else {
        Alert.alert(
          'Error',
          error.response?.data?.error || 'Failed to create property.',
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // --- Location Navigation Helpers ---
  const canProceedLocation = () => {
      switch (locationStep) {
        case 'city':
          return !!selectedCity || !!cityQuery.trim();
        case 'manual':
          return !!cityQuery.trim();
        case 'town_area':
          return !!townArea.trim();
        case 'mark_location':
          return !!tempMarkerPosition;
        case 'street_pincode':
          return !!streetName.trim() && pincode.length === 6;
        default:
          return false;
      }
  };

  const handleLocationNext = () => {
      if (!canProceedLocation()) return;
      switch (locationStep) {
        case 'city':
          if (selectedCity) {
            setLocationStep('town_area');
          } else if (cityQuery.trim()) {
            handleManualCityEntry();
          }
          break;
        case 'manual':
          handleManualCityEntry();
          break;
        case 'town_area':
          handleTownAreaSubmit();
          break;
        case 'mark_location':
          setLocationStep('street_pincode');
          break;
        case 'street_pincode':
          handleStreetPincodeSubmit();
          break;
      }
  };

  const handleLocationBack = () => {
    if (locationStep === 'manual') setLocationStep('city');
    else if (locationStep === 'town_area') setLocationStep('city');
    else if (locationStep === 'mark_location')
        setLocationStep(selectedCity ? 'town_area' : 'manual');
    else if (locationStep === 'street_pincode') setLocationStep('mark_location');
  };


  const renderStepIndicator = () => (
    <View
      style={[
        styles.stepIndicator,
        { backgroundColor: bgColor, borderBottomColor: border },
      ]}
    >
      {[1, 2, 3, 4].map(step => (
        <View key={step} style={styles.stepContainer}>
          <View
            style={[
              styles.stepCircle,
              {
                backgroundColor:
                  currentStep >= step
                    ? primary
                    : isDarkMode
                    ? '#2C2F5A'
                    : '#EDF0F7',
              },
            ]}
          >
            <Text
              style={[
                styles.stepText,
                { color: currentStep >= step ? '#FFFFFF' : textMuted },
              ]}
            >
              {step}
            </Text>
          </View>
          <Text
            style={[
              styles.stepLabel,
              { color: currentStep >= step ? primary : textMuted },
            ]}
          >
            {step === 1
              ? 'Type'
              : step === 2
              ? 'Location'
              : step === 3
              ? 'Details'
              : 'Photos'}
          </Text>
        </View>
      ))}
    </View>
  );

  const renderLocationStepIndicator = () => (
      <View
        style={[
          styles.locationStepIndicator,
          { backgroundColor: bgColor, borderBottomColor: border },
        ]}
      >
        {[
          { key: 'city', label: 'City' },
          { key: 'town_area', label: 'Area' },
          { key: 'mark_location', label: 'Map' },
          { key: 'street_pincode', label: 'Details' },
        ].map((step, index) => {
          const isActive =
            (step.key === 'city' &&
              (locationStep === 'city' || locationStep === 'manual')) ||
            (step.key === 'town_area' && locationStep === 'town_area') ||
            (step.key === 'mark_location' && locationStep === 'mark_location') ||
            (step.key === 'street_pincode' && locationStep === 'street_pincode');
          const isCompleted =
            (step.key === 'city' &&
                locationStep !== 'city' &&
                locationStep !== 'manual') ||
            (step.key === 'town_area' &&
              ['mark_location', 'street_pincode'].includes(locationStep)) ||
            (step.key === 'mark_location' &&
                locationStep === 'street_pincode') ||
            (step.key === 'street_pincode' && !!selectedLocationDisplay);
          return (
            <View key={step.key} style={styles.locationStepItem}>
              <View
                style={[
                  styles.locationStepDot,
                  {
                    backgroundColor: isCompleted
                      ? primary
                      : isActive
                      ? primary
                      : 'transparent',
                    borderColor: isActive || isCompleted ? primary : textMuted,
                  },
                ]}
              >
                {isCompleted && (
                  <Text style={styles.checkMark}>✓</Text>
                )}
              </View>
              <Text
                style={[
                  styles.locationStepLabel,
                  { color: isActive || isCompleted ? primary : textMuted },
                ]}
                numberOfLines={1}
              >
                {step.label}
              </Text>
              {index < 3 && (
                <View style={[styles.locationStepLine, { backgroundColor: border }]} />
              )}
            </View>
          );
        })}
      </View>
  );

  const renderMap = () => {
    const mapCenter = cityLocation || currentLocation;
    if (!mapCenter)
      return (
        <View style={[styles.mapPlaceholder, { backgroundColor: cardBg }]}>
          <ActivityIndicator size="large" color={primary} />
        </View>
      );
    return (
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={{
          ...mapCenter,
          latitudeDelta: 0.002,
          longitudeDelta: 0.002,
        }}
        onPress={handleMapPress}
        showsUserLocation={true}
        showsMyLocationButton={false}
      >
        {(tempMarkerPosition || selectedCity) && (
          <Marker
            coordinate={
              tempMarkerPosition || {
                latitude: mapCenter.latitude,
                longitude: mapCenter.longitude,
              }
            }
            title="Selected Location"
            draggable={false}
          />
        )}
      </MapView>
    );
  };

  const renderLocationContent = () => {
      // If location is already saved/selected, show summary
      if (selectedLocationDisplay) {
        return (
            <View style={[styles.stepContent, { backgroundColor: bgColor }]}>
                 <View
                style={[
                  styles.locationSummary,
                  { backgroundColor: cardBg, borderColor: border },
                ]}
              >
                <View style={styles.locationTitleContainer}>
                  <MapPin width={20} height={20} color={textPrimary} />
                  <Text style={[styles.locationTitle, { color: textPrimary }]}>
                    Selected Location
                  </Text>
                </View>
                <Text style={[styles.locationAddress, { color: textPrimary }]}>
                  {selectedLocationDisplay.address}
                </Text>
                <Text style={[styles.locationDetails, { color: textMuted }]}>
                  {selectedLocationDisplay.city}, {selectedLocationDisplay.state},{' '}
                  {selectedLocationDisplay.country}
                </Text>
                <Text style={[styles.locationCoords, { color: textMuted }]}>
                  Lat: {selectedLocationDisplay.latitude?.toFixed(6)}, Lng:{' '}
                  {selectedLocationDisplay.longitude?.toFixed(6)}
                </Text>
                <TouchableOpacity
                  style={[
                    styles.changeLocationButton,
                    { backgroundColor: '#ef4444' },
                  ]}
                  onPress={resetLocationPicker}
                >
                  <Text
                    style={[styles.changeLocationText, { color: '#FFFFFF' }]}
                  >
                    Change Location
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
        );
      }

      // Otherwise show picker flows
      return (
          <View style={{flex: 1, backgroundColor: bgColor}}>
              {renderLocationStepIndicator()}
              <ScrollView
                style={{ flex: 1, backgroundColor: bgColor }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20, flexGrow: 1 }}
                keyboardShouldPersistTaps="handled"
              >
                {locationStep === 'city' && (
                <View style={styles.subStepContainer}>
                    <Text style={[styles.stepTitle, { color: textPrimary }]}>
                    Enter City Name
                    </Text>
                    <TextInput
                    style={[
                        styles.input,
                        {
                        backgroundColor: cardBg,
                        borderColor: border,
                        color: textPrimary,
                        },
                    ]}
                    value={cityQuery}
                    onChangeText={setCityQuery}
                    placeholder="e.g., Mumbai, Delhi, Chennai"
                    placeholderTextColor={textMuted}
                    selectionColor={primary}
                    />
                    {locationLoading && (
                    <ActivityIndicator
                        size="small"
                        color={primary}
                        style={{ marginVertical: 10 }}
                    />
                    )}
                    {citySuggestions.length > 0 && (
                    <FlatList
                        data={citySuggestions}
                        keyExtractor={item => item.id.toString()}
                        style={styles.areaList}
                        showsVerticalScrollIndicator={false}
                        scrollEnabled={false}
                        renderItem={({ item }) => (
                        <TouchableOpacity
                            style={[
                            styles.areaOption,
                            { backgroundColor: cardBg, borderColor: border },
                            ]}
                            onPress={() => handleCitySelect(item)}
                        >
                            <View style={styles.areaOptionContent}>
                            <Text
                                style={[styles.areaOptionTitle, { color: textPrimary }]}
                            >
                                {item.name}
                            </Text>
                            <Text
                                style={[
                                styles.areaOptionSubtitle,
                                { color: textMuted },
                                ]}
                            >
                                {item.region}, {item.country}
                            </Text>
                            </View>
                            <ArrowRight width={20} height={20} color={textPrimary} />
                        </TouchableOpacity>
                        )}
                    />
                    )}
                    <TouchableOpacity
                    style={[
                        styles.manualButton,
                        {
                        backgroundColor: isDarkMode
                            ? 'rgba(108,92,231,0.1)'
                            : '#E0E7FF',
                        },
                    ]}
                    onPress={() => setLocationStep('manual')}
                    >
                    <Text style={[styles.manualButtonText, { color: primary }]}>
                        Can’t find your city? Enter manually
                    </Text>
                    </TouchableOpacity>
                </View>
                )}
                {locationStep === 'manual' && (
                <View style={styles.subStepContainer}>
                    <Text style={[styles.stepTitle, { color: textPrimary }]}>
                    Enter City Manually
                    </Text>
                    <View style={isNarrow ? null : styles.row}>
                    <TextInput
                        style={[
                        styles.input,
                        !isNarrow && styles.halfWidth,
                        {
                            backgroundColor: cardBg,
                            borderColor: border,
                            color: textPrimary,
                        },
                        ]}
                        value={cityQuery}
                        onChangeText={setCityQuery}
                        placeholder="City name"
                        placeholderTextColor={textMuted}
                        selectionColor={primary}
                    />
                    <TextInput
                        style={[
                        styles.input,
                        !isNarrow && styles.halfWidth,
                        {
                            backgroundColor: cardBg,
                            borderColor: border,
                            color: textPrimary,
                        },
                        ]}
                        value={townArea}
                        onChangeText={setTownArea}
                        placeholder="Town / Village / Area"
                        placeholderTextColor={textMuted}
                        selectionColor={primary}
                    />
                    </View>
                </View>
                )}
                {locationStep === 'town_area' && selectedCity && (
                <View style={styles.subStepContainer}>
                    <Text style={[styles.stepTitle, { color: textPrimary }]}>
                    Enter Town/Area
                    </Text>
                    <TextInput
                    style={[
                        styles.input,
                        {
                        backgroundColor: cardBg,
                        borderColor: border,
                        color: textPrimary,
                        },
                    ]}
                    value={townArea}
                    onChangeText={setTownArea}
                    placeholder={`e.g., Andheri, Koramangala`}
                    placeholderTextColor={textMuted}
                    selectionColor={primary}
                    />
                </View>
                )}
                {locationStep === 'mark_location' && (
                <View style={styles.mapStepContainer}>
                    <Text style={[styles.stepSubtitle, { color: textMuted }]}>
                    Tap on the map to mark your exact location
                    </Text>
                    <View
                    style={[
                        styles.mapContainer,
                        { backgroundColor: cardBg, borderColor: border },
                    ]}
                    >
                    {renderMap()}
                    </View>
                </View>
                )}
                {locationStep === 'street_pincode' && (
                <View style={styles.subStepContainer}>
                    <Text style={[styles.stepTitle, { color: textPrimary }]}>
                    Enter Street & PIN Code
                    </Text>
                    <View style={isNarrow ? null : styles.row}>
                    <TextInput
                        style={[
                        styles.input,
                        !isNarrow && styles.halfWidth,
                        {
                            backgroundColor: cardBg,
                            borderColor: border,
                            color: textPrimary,
                        },
                        ]}
                        value={streetName}
                        onChangeText={setStreetName}
                        placeholder="Street name and number"
                        placeholderTextColor={textMuted}
                        selectionColor={primary}
                    />
                    <TextInput
                        style={[
                        styles.input,
                        !isNarrow && styles.halfWidth,
                        {
                            backgroundColor: cardBg,
                            borderColor: border,
                            color: textPrimary,
                        },
                        ]}
                        value={pincode}
                        onChangeText={setPincode}
                        placeholder="6-digit PIN code"
                        placeholderTextColor={textMuted}
                        keyboardType="numeric"
                        maxLength={6}
                        selectionColor={primary}
                    />
                    </View>
                </View>
                )}
            </ScrollView>
            
            {/* Location Picker Navigation */}
            <View
            style={[
            styles.navigation,
            { backgroundColor: cardBg, borderTopColor: border },
            ]}
            >
                {/* Back Button within Location Picker */}
                {locationStep !== 'city' && (
                    <TouchableOpacity
                        style={[
                        styles.navButton,
                        styles.backButton,
                        { borderColor: border },
                        ]}
                        onPress={handleLocationBack}
                    >
                        <Text style={[styles.navButtonText, { color: textMuted }]}>
                        Back
                        </Text>
                    </TouchableOpacity>
                )}
                {/* Back Button for overall screen if at first location step */}
                {locationStep === 'city' && (
                     <TouchableOpacity
                        style={[
                        styles.navButton,
                        styles.backButton,
                        { borderColor: border },
                        ]}
                        onPress={prevStep}
                    >
                        <Text style={[styles.navButtonText, { color: textMuted }]}>
                        Back
                        </Text>
                    </TouchableOpacity>
                )}

                <View style={styles.navSpacer} />

                <TouchableOpacity
                    style={[
                        styles.navButton,
                        styles.nextButton,
                        { backgroundColor: primary },
                        !canProceedLocation() && styles.navButtonDisabled,
                    ]}
                    onPress={handleLocationNext}
                    disabled={!canProceedLocation()}
                >
                <Text style={[styles.navButtonText, { color: '#FFFFFF' }]}>
                    {locationStep === 'street_pincode' ? 'Save Location' : 'Next'}
                </Text>
                </TouchableOpacity>
            </View>
        </View>
      )
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <View style={[styles.stepContent, { backgroundColor: bgColor }]}>
            <Text style={[styles.stepTitle, { color: textPrimary }]}>
              Select Property Type
            </Text>
            <Text style={[styles.stepSubtitle, { color: textMuted }]}>
              Choose the type of property you want to list
            </Text>
            <View style={styles.propertyTypeGrid}>
              {propertyTypes.map(type => (
                <TouchableOpacity
                  key={type.value}
                  style={[
                    styles.propertyTypeCard,
                    { backgroundColor: cardBg, borderColor: border },
                    formData.propertyType === type.value && {
                      backgroundColor: primary,
                    },
                  ]}
                  onPress={() =>
                    setFormData(prev => ({ ...prev, propertyType: type.value }))
                  }
                >
                  <Text
                    style={[
                      styles.propertyTypeText,
                      {
                        color:
                          formData.propertyType === type.value
                            ? '#FFFFFF'
                            : textPrimary,
                      },
                    ]}
                  >
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      case 2:
        return renderLocationContent();
      case 3:
        return (
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.detailsScrollView}
          >
            <View style={styles.stepContent}>
              <Text style={[styles.stepTitle, { color: textPrimary }]}>
                Property Details
              </Text>
              <Text style={[styles.stepSubtitle, { color: textMuted }]}>
                Enter pricing and property information
              </Text>
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: textPrimary }]}>
                  Area (sqft) *
                </Text>
                <TextInput
                  ref={areaInputRef}
                  style={[
                    styles.input,
                    {
                      backgroundColor: cardBg,
                      borderColor: border,
                      color: textPrimary,
                    },
                  ]}
                  value={formData.area}
                  onChangeText={v => {
                    // Strip non-digits and cap at 6 chars so a 10-digit
                    // phone number autofill is rejected at the native layer too
                    const cleaned = v.replace(/[^0-9]/g, '').slice(0, 6);
                    // setNativeProps pushes the cleaned text back to the
                    // native EditText SYNCHRONOUSLY, overwriting what
                    // Android autofill just wrote before React reconciles
                    if (cleaned !== v) {
                      areaInputRef.current?.setNativeProps({ text: cleaned });
                    }
                    handleInputChange('area', cleaned);
                  }}
                  placeholder="Area in sqft"
                  placeholderTextColor={textMuted}
                  keyboardType="numeric"
                  maxLength={6}
                  selectionColor={primary}
                  autoComplete="off"
                  textContentType="none"
                  importantForAutofill="no"
                  blurOnSubmit={false}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: textPrimary }]}>
                  Price per sqft *
                </Text>
                <TextInput
                  ref={priceInputRef}
                  style={[
                    styles.input,
                    {
                      backgroundColor: cardBg,
                      borderColor: border,
                      color: textPrimary,
                    },
                  ]}
                  value={formData.pricePerSqft}
                  onChangeText={v => {
                    const cleaned = v.replace(/[^0-9]/g, '').slice(0, 7);
                    if (cleaned !== v) {
                      priceInputRef.current?.setNativeProps({ text: cleaned });
                    }
                    handleInputChange('pricePerSqft', cleaned);
                  }}
                  placeholder="₹"
                  placeholderTextColor={textMuted}
                  keyboardType="numeric"
                  maxLength={7}
                  selectionColor={primary}
                  autoComplete="off"
                  textContentType="none"
                  importantForAutofill="no"
                  blurOnSubmit={false}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: textPrimary }]}>
                  Total Price
                </Text>
                <View
                  style={[
                    styles.input,
                    styles.totalPriceDisplay,
                    { backgroundColor: cardBg, borderColor: border },
                  ]}
                >
                  <Text style={[styles.totalPriceText, { color: textMuted }]}>
                    {calculateTotalPrice()
                      ? `₹${calculateTotalPrice()}`
                      : 'Enter area & price'}
                  </Text>
                </View>
              </View>
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: textPrimary }]}>
                  Contact Info *
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: cardBg,
                      borderColor: border,
                      color: textPrimary,
                    },
                  ]}
                  value={formData.contactInfo}
                  onChangeText={v => handleInputChange('contactInfo', v)}
                  placeholder="Phone number"
                  placeholderTextColor={textMuted}
                  keyboardType="phone-pad"
                  maxLength={10}
                  selectionColor={primary}
                  autoComplete="tel"
                  textContentType="telephoneNumber"
                  importantForAutofill="yes"
                />
              </View>
              {(formData.propertyType === 'APARTMENT' ||
                formData.propertyType === 'HOUSE') && (
                <>
                  <View style={styles.row}>
                    <View style={[styles.inputGroup, styles.halfWidth]}>
                      <Text style={[styles.label, { color: textPrimary }]}>
                        Bedrooms
                      </Text>
                      <TextInput
                        style={[
                          styles.input,
                          {
                            backgroundColor: cardBg,
                            borderColor: border,
                            color: textPrimary,
                          },
                        ]}
                        value={formData.bedrooms}
                        onChangeText={v => handleInputChange('bedrooms', v)}
                        placeholder="No of bedrooms"
                        placeholderTextColor={textMuted}
                        keyboardType="numeric"
                        selectionColor={primary}
                      />
                    </View>
                    <View style={[styles.inputGroup, styles.halfWidth]}>
                      <Text style={[styles.label, { color: textPrimary }]}>
                        Bathrooms
                      </Text>
                      <TextInput
                        style={[
                          styles.input,
                          {
                            backgroundColor: cardBg,
                            borderColor: border,
                            color: textPrimary,
                          },
                        ]}
                        value={formData.bathrooms}
                        onChangeText={v => handleInputChange('bathrooms', v)}
                        placeholder="No of bathrooms"
                        placeholderTextColor={textMuted}
                        keyboardType="numeric"
                        selectionColor={primary}
                      />
                    </View>
                  </View>
                  <View style={styles.inputGroup}>
                    <Text style={[styles.label, { color: textPrimary }]}>
                      Features (comma separated)
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: cardBg,
                          borderColor: border,
                          color: textPrimary,
                        },
                      ]}
                      value={formData.features}
                      onChangeText={v => handleInputChange('features', v)}
                      placeholder="Pool, Garden, etc."
                      placeholderTextColor={textMuted}
                      selectionColor={primary}
                    />
                  </View>
                  <View style={styles.inputGroup}>
                    <Text style={[styles.label, { color: textPrimary }]}>
                      Amenities (comma separated)
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: cardBg,
                          borderColor: border,
                          color: textPrimary,
                        },
                      ]}
                      value={formData.amenities}
                      onChangeText={v => handleInputChange('amenities', v)}
                      placeholder="Gym, Parking, etc."
                      placeholderTextColor={textMuted}
                      selectionColor={primary}
                    />
                  </View>
                </>
              )}
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: textPrimary }]}>
                  Description
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    styles.textArea,
                    {
                      backgroundColor: cardBg,
                      borderColor: border,
                      color: textPrimary,
                    },
                  ]}
                  value={formData.description}
                  onChangeText={v => handleInputChange('description', v)}
                  placeholder="Describe the property..."
                  placeholderTextColor={textMuted}
                  multiline
                  numberOfLines={4}
                  selectionColor={primary}
                />
              </View>
            </View>
          </ScrollView>
        );
      case 4:
        return (
          <View style={[styles.stepContent, { backgroundColor: bgColor }]}>
            <Text style={[styles.stepTitle, { color: textPrimary }]}>
              Property Photos
            </Text>
            <View
              style={[
                styles.photoUploadArea,
                { backgroundColor: cardBg, borderColor: border },
              ]}
            >
              {selectedImages.length === 0 && (
                <View style={styles.photoInstructionContainer}>
                  <UploadCloud width={20} height={20} color={textMuted} />
                  <Text style={[styles.photoInstruction, { color: textMuted }]}>
                    {' '}
                    {formData.propertyType === 'LAND'
                      ? 'Upload land/plot photos'
                      : formData.propertyType === 'APARTMENT'
                      ? 'Upload apartment photos'
                      : formData.propertyType === 'HOUSE'
                      ? 'Upload house photos'
                      : 'Upload commercial photos'}
                  </Text>
                </View>
              )}
              <TouchableOpacity
                style={[
                  styles.uploadButton,
                  { 
                    backgroundColor: primary,
                    marginTop: selectedImages.length > 0 ? 80 : 0
                  },
                  imageProcessing && styles.uploadButtonDisabled,
                ]}
                onPress={handleImageSelect}
                disabled={imageProcessing}
              >
                <Text style={[styles.uploadButtonText, { color: '#FFFFFF' }]}>
                  {imageProcessing ? 'Processing...' : 'Select Photos'}
                </Text>
              </TouchableOpacity>
              <Text style={[styles.photoNote, { color: textMuted }]}>
                Min: 2 | Max: 3 photos
              </Text>
              {selectedImages.length > 0 && (
                <View style={styles.selectedImagesContainer}>
                  <Text
                    style={[styles.selectedImagesTitle, { color: textPrimary }]}
                  >
                    Selected ({selectedImages.length}/3)
                  </Text>
                  <FlatList
                    data={selectedImages}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(_, i) => i.toString()}
                    contentContainerStyle={{ paddingHorizontal: 10 }}
                    renderItem={({ item, index }) => (
                      <View style={styles.imageContainer}>
                        {item.uri ? (
                          <Image
                            source={{ uri: item.uri }}
                            style={styles.selectedImage}
                          />
                        ) : (
                          <View style={styles.selectedImage}>
                            <Text style={styles.imagePlaceholder}>🏠</Text>
                          </View>
                        )}
                        <TouchableOpacity
                          style={[
                            styles.removeImageButton,
                            { backgroundColor: '#ef4444' },
                          ]}
                          onPress={() => {
                            const newImages = [...selectedImages];
                            newImages.splice(index, 1);
                            setSelectedImages(newImages);
                          }}
                        >
                          <Close width={12} height={12} color="#FFFFFF" />
                        </TouchableOpacity>
                      </View>
                    )}
                  />
                </View>
              )}
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  const renderNavigation = () => {
    // If we are in the middle of location picking, the navigation is handled inside renderLocationContent
    if (currentStep === 2 && !selectedLocationDisplay) {
        return null; 
    }

    return (
      <View
        style={[
          styles.navigation,
          { backgroundColor: cardBg, borderTopColor: border },
        ]}
      >
        {currentStep > 1 && (
          <TouchableOpacity
            style={[
              styles.navButton,
              styles.backButton,
              { borderColor: border },
            ]}
            onPress={prevStep}
          >
            <Text style={[styles.navButtonText, { color: textMuted }]}>
              Back
            </Text>
          </TouchableOpacity>
        )}
        {currentStep > 1 && <View style={styles.navSpacer} />}
        {currentStep < 4 ? (
          <TouchableOpacity
            style={[
              styles.navButton,
              styles.nextButton,
              { backgroundColor: primary },
              !validateStep(currentStep) && styles.navButtonDisabled,
            ]}
            onPress={nextStep}
            disabled={!validateStep(currentStep)}
          >
            <Text style={[styles.navButtonText, { color: '#FFFFFF' }]}>
              Next
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[
              styles.navButton,
              styles.nextButton,
              { backgroundColor: primary },
            ]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={[styles.navButtonText, { color: '#FFFFFF' }]}>
              {loading ? 'Creating...' : 'Create Property'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bgColor }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, backgroundColor: bgColor }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <View
          style={[
            styles.header,
            { backgroundColor: bgColor, borderBottomColor: border },
          ]}
        >
          <Text style={[styles.headerTitle, { color: textPrimary }]}>
            Add New Property
          </Text>
          <Text style={[styles.headerSubtitle, { color: textMuted }]}>
            Step {currentStep} of 4
          </Text>
        </View>

        {renderStepIndicator()}

        <View style={[styles.content, { backgroundColor: bgColor }]}>
          {renderStepContent()}
        </View>

        {renderNavigation()}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 24,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 24, fontWeight: '800' },
  headerSubtitle: { fontSize: 16, marginTop: 8 },
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 20,
    borderBottomWidth: 1,
  },
  stepContainer: { alignItems: 'center' },
  stepCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  stepText: { fontSize: 16, fontWeight: '700' },
  stepLabel: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase' },
  content: { flex: 1, padding: 24 },
  stepContent: { flex: 1 },
  stepTitle: { fontSize: 24, fontWeight: '800', marginBottom: 8 },
  stepSubtitle: { fontSize: 16, marginBottom: 24 },
  detailsScrollView: { flex: 1 },
  propertyTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  propertyTypeCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    width: '48%',
    alignItems: 'center',
    borderWidth: 1,
  },
  propertyTypeText: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
  locationSummary: {
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
  },
  locationTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  locationTitle: { fontSize: 18, fontWeight: '700', marginLeft: 8 },
  locationAddress: { fontSize: 16, marginBottom: 8 },
  locationDetails: { fontSize: 14, marginBottom: 8 },
  locationCoords: { fontSize: 12 },
  changeLocationButton: {
    marginTop: 16,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 16,
    alignSelf: 'flex-start',
  },
  changeLocationText: { fontSize: 14, fontWeight: '700' },
  photoUploadArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    padding: 24,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  photoInstructionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  photoInstruction: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  uploadButton: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    marginBottom: 16,
  },
  uploadButtonDisabled: { opacity: 0.6 },
  uploadButtonText: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
  photoNote: { fontSize: 14, textAlign: 'center' },
  selectedImagesContainer: { marginTop: 24, paddingTop: 24, borderTopWidth: 1 },
  selectedImagesTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
    textAlign: 'center',
  },
  imageContainer: { marginRight: 12, position: 'relative' },
  selectedImage: { width: 60, height: 60, borderRadius: 8, borderWidth: 1 },
  imagePlaceholder: { fontSize: 24, color: '#B0B8D0', textAlign: 'center' },
  removeImageButton: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
  },
  textArea: { height: 100, textAlignVertical: 'top' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  halfWidth: { width: '48%' },
  totalPriceDisplay: {
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 16,
  },
  totalPriceText: { fontSize: 16, fontWeight: '500', textAlign: 'center' },
  navigation: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  navButton: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  backButton: { backgroundColor: 'transparent', borderWidth: 1 },
  nextButton: { backgroundColor: '#6C5CE7' },
  navButtonDisabled: { opacity: 0.5 },
  navButtonText: { fontSize: 16, fontWeight: '600' },
  navSpacer: { width: 16 },
  
  // -- Location Picker Styles --
  locationStepIndicator: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 10
  },
  locationStepItem: {
    alignItems: 'center',
    flex: 1,
    position: 'relative',
  },
  locationStepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    marginBottom: 4,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
    backgroundColor: 'transparent',
  },
  checkMark: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  locationStepLabel: {
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  locationStepLine: {
    position: 'absolute',
    top: 12,
    left: '50%',
    width: '100%',
    height: 2,
    zIndex: 0,
  },
  subStepContainer: {
      flex: 1,
      padding: 20,
  },
  areaList: { flex: 1, marginTop: 10 },
  areaOption: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  areaOptionContent: { flex: 1 },
  areaOptionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  areaOptionSubtitle: { fontSize: 14 },
  manualButton: {
    marginTop: 10,
    padding: 14,
    borderRadius: 12,
    alignSelf: 'stretch',
  },
  manualButtonText: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
  mapStepContainer: { flex: 1 },
  mapContainer: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    minHeight: 300,
  },
  map: { flex: 1 },
  mapPlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});

export default AddEditPropertyScreen;
