import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Image,
  Alert,
  Platform,
  Modal,
} from 'react-native';
import {
  NavigationProp,
  useNavigation,
  useFocusEffect,
} from '@react-navigation/native';
import { apiService, Property } from '../utils/api';
import { useTheme } from '../context/ThemeContext';
import { useSubscription } from '../context/SubscriptionContext';
import Svg, { Path, Rect } from 'react-native-svg'; // ✅ Removed unused SvgCircle

// ====== ✅ SVG Icons (Approved Set) ======

const DeleteIcon = ({ size = 20, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 6H21"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const AddIcon = ({ size = 20, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 5V19"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M5 12H19"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CheckboxEmpty = ({ size = 24, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x="4"
      y="4"
      width="16"
      height="16"
      rx="4"
      stroke={color}
      strokeWidth="2"
    />
  </Svg>
);

const CheckboxChecked = ({ size = 24, color = '#FF6EC7' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="4" y="4" width="16" height="16" rx="4" fill={color} />
    <Path
      d="M8 12L10.5 14.5L16 9"
      stroke="#FFFFFF"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const MenuIcon = ({ size = 20, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 6C13.1046 6 14 5.10457 14 4C14 2.89543 13.1046 2 12 2C10.8954 2 10 2.89543 10 4C10 5.10457 10.8954 6 12 6Z"
      fill={color}
    />
    <Path
      d="M12 14C13.1046 14 14 13.1046 14 12C14 10.8954 13.1046 10 12 10C10.8954 10 10 10.8954 10 12C10 13.1046 10.8954 14 12 14Z"
      fill={color}
    />
    <Path
      d="M12 22C13.1046 22 14 21.1046 14 20C14 18.8954 13.1046 18 12 18C10.8954 18 10 18.8954 10 20C10 21.1046 10.8954 22 12 22Z"
      fill={color}
    />
  </Svg>
);

// ====== Status Color Mapping ======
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

// ====== PropertyCard Component ======
const PropertyCard = ({
  property,
  navigation,
  isDarkMode,
  isDeleteMode,
  isSelected,
  onToggleSelection,
}: {
  property: Property;
  navigation: any;
  isDarkMode?: boolean;
  isDeleteMode?: boolean;
  isSelected?: boolean;
  onToggleSelection?: () => void;
}) => (
  <TouchableOpacity
    style={[
      styles.propertyCard,
      isDarkMode ? styles.darkPropertyCard : styles.lightPropertyCard,
      styles.shadow,
      isSelected && styles.selectedPropertyCard,
    ]}
    onPress={() => {
      if (isDeleteMode) {
        onToggleSelection?.();
      } else {
        navigation.navigate('PropertyDetails', { propertyId: property.id });
      }
    }}
  >
    <View style={styles.propertyImageContainer}>
      {isDeleteMode && (
        <View style={styles.checkboxContainer}>
          {isSelected ? (
            <CheckboxChecked color="#FF6EC7" size={20} />
          ) : (
            <CheckboxEmpty
              color={isDarkMode ? '#B0B8D0' : '#5C668C'}
              size={20}
            />
          )}
        </View>
      )}
      {property.images?.[0] ? (
        <Image
          source={{ uri: property.images[0] }}
          style={styles.cardImage}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.cardImage, styles.placeholderImage]}>
          <Text style={styles.imagePlaceholder}>🏠</Text>
        </View>
      )}
    </View>
    <View style={styles.propertyInfo}>
      <Text
        style={[
          styles.propertyTitle,
          isDarkMode ? { color: '#FFFFFF' } : { color: '#1A1F71' },
        ]}
        numberOfLines={2}
      >
        {property.propertyType || 'Property'} in{' '}
        {property.location
          ? `${property.location.city}, ${property.location.state}`
          : 'Unknown Location'}
      </Text>
      <Text style={styles.propertyPrice}>
        ₹{property.pricePerSqft?.toLocaleString()}/sqft
        {property.totalPrice &&
          ` (₹${property.totalPrice.toLocaleString()} total)`}
      </Text>
      <View style={styles.propertyDetails}>
        {property.area && (
          <Text
            style={[
              styles.detailText,
              isDarkMode ? null : styles.lightDetailText,
            ]}
          >
            📐 {property.area} sqft
          </Text>
        )}
        {property.bedrooms && (
          <Text
            style={[
              styles.detailText,
              isDarkMode ? null : styles.lightDetailText,
            ]}
          >
            🛏️ {property.bedrooms} bed
          </Text>
        )}
        {property.bathrooms && (
          <Text
            style={[
              styles.detailText,
              isDarkMode ? null : styles.lightDetailText,
            ]}
          >
            🚿 {property.bathrooms} bath
          </Text>
        )}
      </View>
      <Text
        style={[
          styles.propertyDescription,
          isDarkMode ? { color: '#B0B8D0' } : { color: '#5C668C' },
        ]}
        numberOfLines={2}
      >
        {property.description}
      </Text>
      <View style={styles.propertyFooter}>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(property.status) },
          ]}
        >
          <Text style={styles.statusBadgeText}>
            {property.status.toLowerCase().replace('_', ' ')}
          </Text>
        </View>
      </View>
    </View>
  </TouchableOpacity>
);


// ====== Navigation Types ======
type RootStackParamList = {
  PropertyDetails: { propertyId: string };
  AddEditProperty: undefined;
  SubscriptionPlans: undefined;
};

type NavigationProps = NavigationProp<RootStackParamList>;

// ====== Main Screen ======
const PropertiesScreen = () => {
  const navigation = useNavigation<NavigationProps>();
  const { isDarkMode } = useTheme();
  const { subscription, usage, refreshSubscription } =
    useSubscription();

  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 5, 
    total: 0,
    pages: 0,
  });
  const [visibility, setVisibility] = useState<{ totalCountInDb: number; visibilityLimit: number; isLimited: boolean } | null>(null);
  const [isDeleteMode, setIsDeleteMode] = useState(false);
  const [selectedProperties, setSelectedProperties] = useState<Set<string>>(
    new Set(),
  );
  const [isLoadingProperties, setIsLoadingProperties] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const hasLoadedRef = useRef(false);

  // ✅ Fixed: removed early return guard, exhaustive deps
  const loadProperties = useCallback(
    async (page = 1, append = false) => {
      setIsLoadingProperties(true);
      try {
        const params: any = {
          page,
          limit: pagination.limit,
        };

        const response = await apiService.getUserProperties(params);

        if (append) {
          setProperties(prev => [...prev, ...response.properties]);
        } else {
          setProperties(response.properties);
        }

        setPagination(response.pagination);
        setVisibility(response.visibility || null);
        await refreshSubscription();
      } catch (error) {
        console.error('Error loading properties:', error);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setIsLoadingProperties(false);
      }
    },
    [pagination.limit, refreshSubscription],
  );

  useFocusEffect(
    useCallback(() => {
      if (!hasLoadedRef.current) {
        loadProperties(1, false);
        hasLoadedRef.current = true;
      }
      return () => {
        hasLoadedRef.current = false;
      };
    }, [loadProperties]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadProperties(1, false);
  };

  const loadMore = () => {
    if (pagination.page < pagination.pages && !isLoadingProperties) {
      loadProperties(pagination.page + 1, true);
    }
  };

  const togglePropertySelection = (propertyId: string) => {
    setSelectedProperties(prev => {
      const newSet = new Set(prev);
      newSet.has(propertyId)
        ? newSet.delete(propertyId)
        : newSet.add(propertyId);
      return newSet;
    });
  };

  const handleDeleteSelected = async () => {
    if (selectedProperties.size === 0) {
      Alert.alert('No Selection', 'Please select properties to delete.');
      return;
    }

    Alert.alert(
      'Confirm Delete',
      `Are you sure you want to delete ${selectedProperties.size} property(ies)? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const deletePromises = Array.from(selectedProperties).map(id =>
                apiService.deleteProperty(id),
              );
              await Promise.all(deletePromises);

              await loadProperties(1, false);
              setSelectedProperties(new Set());
              setIsDeleteMode(false);

              Alert.alert('Success', 'Properties deleted successfully.');
            } catch (error) {
              console.error('Error deleting properties:', error);
              Alert.alert(
                'Error',
                'Failed to delete some properties. Please try again.',
              );
            }
          },
        },
      ],
    );
  };

  // ✅ Theme tokens — only used ones
  const bgColor = isDarkMode ? '#2C2F5A' : '#F8FAFF';
  const primary = '#6C5CE7';
  const magenta = '#FF6EC7';
  const textPrimary = isDarkMode ? '#FFFFFF' : '#1A1F71';
  const textMuted = isDarkMode ? '#B0B8D0' : '#5C668C';

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          isDarkMode && styles.darkHeader,
          !isDarkMode && styles.lightHeader,
        ]}
      >
        <Text
          style={[
            styles.headerTitle,
            { color: textPrimary },
          ]}
        >
          Your Properties
        </Text>
        <View style={styles.headerButtons}>
          {!isDeleteMode ? (
            <>
              <TouchableOpacity
                style={[
                  styles.iconButton,
                  { backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF' },
                ]}
                onPress={() => setShowMenu(!showMenu)}
              >
                <MenuIcon color={textPrimary} size={20} />
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={[
                  styles.cancelButton,
                  { backgroundColor: isDarkMode ? '#24274A' : '#F1F5F9' },
                ]}
                onPress={() => {
                  setIsDeleteMode(false);
                  setSelectedProperties(new Set());
                }}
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
                  styles.deleteSelectedButton,
                  {
                    backgroundColor:
                      selectedProperties.size > 0 ? magenta : '#E2E8F0',
                  },
                ]}
                onPress={handleDeleteSelected}
                disabled={selectedProperties.size === 0}
              >
                <Text
                  style={[
                    styles.deleteSelectedButtonText,
                    {
                      color:
                        selectedProperties.size > 0 ? '#FFFFFF' : '#94A3B8',
                    },
                  ]}
                >
                  Remove ({selectedProperties.size})
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      {/* Menu Modal */}
      <Modal
        visible={showMenu && !isDeleteMode}
        transparent={true}
        animationType="none"
        onRequestClose={() => setShowMenu(false)}
      >
        <TouchableOpacity
          style={styles.overlay}
          onPress={() => setShowMenu(false)}
          activeOpacity={1}
        >
          <View
            style={[
              styles.menuDropdown,
              isDarkMode ? styles.darkMenuDropdown : styles.lightMenuDropdown,
            ]}
          >
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                setShowMenu(false);
                const planName = subscription?.subscriptionPlan?.name;
                let limit = 0;
                let upgradeMessage = '';

                if (!subscription || planName === 'Free') {
                  limit = 5;
                  upgradeMessage =
                    'Upgrade to Basic or Pro plan to add more properties.';
                } else if (planName === 'Basic') {
                  limit = 25;
                  upgradeMessage =
                    'Upgrade to Pro plan to add more properties.';
                }

                if (subscription?.status === 'EXPIRED') {
                  Alert.alert(
                    'Subscription Expired. Update Now.',
                    `Your ${planName} subscription has expired. Please update to continue adding properties.`,
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Update',
                        onPress: () => navigation.navigate('SubscriptionPlans' as never),
                      },
                    ]
                  );
                  return;
                }

                const currentCount = visibility?.totalCountInDb ?? usage.properties.current;
                const maxLimit = visibility?.visibilityLimit ?? usage.properties.limit;

                console.log('DEBUG: Add Property Check', {
                    visibility,
                    usageProperties: usage.properties,
                    calculated: { currentCount, maxLimit },
                    plan: planName
                });

                if (currentCount >= maxLimit) {
                  const isFree = planName === 'Free' || !subscription;
                  Alert.alert(
                    isFree ? 'Subscribe Now for this feature' : 'Property Limit Reached',
                    `You've reached the maximum of ${maxLimit} properties for your ${planName} plan.`,
                    [{ text: 'OK', style: 'cancel' }],
                  );
                  return;
                }
                navigation.navigate('AddEditProperty');
              }}
            >
              <AddIcon color={textPrimary} size={20} />
              <Text style={[styles.menuItemText, { color: textPrimary }]}>
                Add Property
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                setShowMenu(false);
                setIsDeleteMode(true);
              }}
            >
              <DeleteIcon color={magenta} size={20} />
              <Text style={[styles.menuItemText, { color: textPrimary }]}>
                Delete Properties
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Visibility Banner */}
      {visibility && visibility.isLimited && (
        <TouchableOpacity 
          style={styles.visibilityBanner}
          onPress={() => navigation.navigate('SubscriptionPlans' as never)}
        >
          <View style={styles.visibilityBannerContent}>
            <Text style={styles.visibilityBannerText}>
              Showing {visibility.visibilityLimit} of {visibility.totalCountInDb} properties. 
              <Text style={styles.upgradeLink}> Upgrade to see all.</Text>
            </Text>
          </View>
        </TouchableOpacity>
      )}


      {/* Properties List */}
      <FlatList
        data={properties}
        renderItem={({ item }) => (
          <PropertyCard
            property={item}
            navigation={navigation}
            isDarkMode={isDarkMode}
            isDeleteMode={isDeleteMode}
            isSelected={selectedProperties.has(item.id)}
            onToggleSelection={() => togglePropertySelection(item.id)}
          />
        )}
        keyExtractor={item => item.id}
        onEndReached={loadMore}
        onEndReachedThreshold={0.1}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={primary}
            colors={[primary]}
          />
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyText, { color: textMuted }]}>
                Loading properties...
              </Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <TouchableOpacity
                style={styles.addPropertyButton}
                onPress={() => {
                  const planName = subscription?.subscriptionPlan?.name;
                  let limit = 0;
                  let upgradeMessage = '';

                if (!subscription || planName === 'Free') {
                  limit = 5;
                  upgradeMessage =
                    'Upgrade to Basic or Pro plan to add more properties.';
                } else if (planName === 'Basic') {
                    limit = 25;
                    upgradeMessage =
                      'Upgrade to Pro plan to add more properties.';
                  }

                  if (subscription?.status === 'EXPIRED') {
                    Alert.alert(
                      'Subscription Expired. Update Now.',
                      `Your ${planName} subscription has expired. Please update to continue adding properties.`,
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Update',
                          onPress: () => navigation.navigate('SubscriptionPlans' as never),
                        },
                      ]
                    );
                    return;
                  }

                  if (usage.properties.current >= usage.properties.limit) {
                    const isFree = planName === 'Free' || !subscription;
                    Alert.alert(
                      isFree ? 'Subscribe Now for this feature' : 'Property Limit Reached',
                      `You've reached the maximum of ${usage.properties.limit} properties for your ${planName} plan.`,
                      [{ text: 'OK', style: 'cancel' }],
                    );
                    return;
                  }
                  navigation.navigate('AddEditProperty');
                }}
              >
                <AddIcon color="#FFFFFF" size={32} />
                <Text style={styles.addPropertyText}>Add Property</Text>
              </TouchableOpacity>
            </View>
          )
        }
        ListFooterComponent={
          pagination.page < pagination.pages ? (
            <View style={styles.loadingMore}>
              <Text style={[styles.loadingMoreText, { color: textMuted }]}>
                Loading more...
              </Text>
            </View>
          ) : null
        }
        contentContainerStyle={{ paddingBottom: 100 }}
      />

      {/* Footer */}
      <View
        style={[
          styles.footer,
          {
            backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
            borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
          },
        ]}
      >
        <Text style={[styles.resultsText, { color: textMuted }]}>
          {visibility ? `${visibility.visibilityLimit} of ${visibility.totalCountInDb} visible` : `${pagination.total} properties found`}
        </Text>
      </View>
    </View>
  );
};

// ====== Styles (unchanged — already correct) ======
const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    padding: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 24,
    alignItems: 'center',
    borderBottomWidth: 1,
    marginTop: 30,
  },
  darkHeader: {
    backgroundColor: '#2C2F5A',
    borderBottomColor: '#4A4E7A',
  },
  lightHeader: {
    backgroundColor: '#F8FAFF',
    borderBottomColor: '#EDF0F7',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  searchInput: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 18,
    fontSize: 16,
    marginRight: 10,
    borderWidth: 1,
    fontFamily: 'System',
  },
  headerButtons: { flexDirection: 'row', alignItems: 'center' },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: '#6C5CE7',
    marginLeft: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#6C5CE7',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 15,
    marginLeft: 6,
    fontFamily: 'System',
  },
  filterContainer: { padding: 16, borderBottomWidth: 1 },
  darkFilterContainer: {
    backgroundColor: '#24274A',
    borderBottomColor: '#4A4E7A',
  },
  lightFilterContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomColor: '#EDF0F7',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  filterTitle: { fontSize: 18, fontWeight: '700', fontFamily: 'System' },
  closeButton: { padding: 4 },
  closeButtonText: { fontSize: 24, fontWeight: '300', color: '#FF6EC7' },
  filterInput: {
    height: 50,
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 14,
    borderWidth: 1,
    fontSize: 15,
    fontFamily: 'System',
  },
  darkFilterInput: {
    backgroundColor: '#24274A',
    borderColor: '#4A4E7A',
    color: '#FFFFFF',
  },
  lightFilterInput: {
    backgroundColor: '#FFFFFF',
    borderColor: '#EDF0F7',
    color: '#1A1F71',
  },
  filterButtons: { flexDirection: 'row', gap: 10 },
  clearButton: {
    flex: 1,
    backgroundColor: '#EF4444',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  clearButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: 'System',
  },
  applyButton: {
    flex: 1,
    backgroundColor: '#10B981',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: 'System',
  },
  propertyCard: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 20,
    overflow: 'hidden',
  },
  darkPropertyCard: { backgroundColor: '#24274A' },
  lightPropertyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDF0F7',
  },
  shadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  propertyImageContainer: {
    width: 100,
    position: 'relative',
    marginTop: 30,
    marginLeft: 25,
  },
  cardImage: { width: 100, height: 100 },
  placeholderImage: {
    backgroundColor: '#2C2F5A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholder: { fontSize: 28, color: '#B0B8D0' },
  checkboxContainer: {
    position: 'absolute',
    top: 8,
    left: 8,
    zIndex: 10,
  },
  propertyInfo: { flex: 1, padding: 20 },
  propertyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
    fontFamily: 'System',
  },
  propertyPrice: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FF6EC7',
    marginBottom: 6,
    fontFamily: 'System',
  },
  propertyDetails: { flexDirection: 'row', marginBottom: 6, flexWrap: 'wrap' },
  detailText: {
    fontSize: 12,
    color: '#B0B8D0',
    marginRight: 16,
    fontFamily: 'System',
  },
  lightDetailText: { color: '#5C668C' },
  propertyDescription: { fontSize: 13, marginBottom: 10, fontFamily: 'System' },
  propertyFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'capitalize',
    fontFamily: 'System',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: { fontSize: 16, textAlign: 'center', fontFamily: 'System' },
  loadingMore: { paddingVertical: 20, alignItems: 'center' },
  loadingMoreText: { fontSize: 14, fontFamily: 'System' },
  footer: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    alignItems: 'center',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  resultsText: { fontSize: 13, fontFamily: 'System' },
  cancelButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    marginRight: 8,
  },
  cancelButtonText: { fontSize: 15, fontWeight: '600', fontFamily: 'System' },
  deleteSelectedButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
  },
  deleteSelectedButtonText: {
    fontSize: 15,
    fontWeight: '600',
    fontFamily: 'System',
  },
  visibilityBanner: {
    padding: 12,
    backgroundColor: '#6C5CE7',
    margin: 16,
    borderRadius: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#6C5CE7',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  visibilityBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  visibilityBannerText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  upgradeLink: {
    color: '#FFD700',
    textDecorationLine: 'underline',
    fontWeight: '700',
  },
  selectedPropertyCard: {
    borderWidth: 2,
    borderColor: '#FF6EC7',
  },
  headerTitle: {
    flex: 1,
    // textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
    fontFamily: 'System',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    zIndex: 5,
  },
  menuDropdown: {
    position: 'absolute',
    top: 120,
    right: 16,
    borderRadius: 12,
    paddingVertical: 8,
    zIndex: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  darkMenuDropdown: {
    backgroundColor: '#24274A',
    borderWidth: 1,
    borderColor: '#4A4E7A',
  },
  lightMenuDropdown: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDF0F7',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  menuItemText: {
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 12,
    fontFamily: 'System',
  },
  addPropertyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6C5CE7',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#6C5CE7',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  addPropertyText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 12,
    fontFamily: 'System',
  },
});

export default PropertiesScreen;
