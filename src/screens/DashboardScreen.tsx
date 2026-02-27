import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Platform,
  Image,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useSubscription } from '../context/SubscriptionContext';
import { apiService, DashboardStats, User } from '../utils/api';

// ✅ SVG Icons
import Svg, { Path, Circle, Rect } from 'react-native-svg';

// 🔹 SVG Icons (outside component)
const HouseIcon = ({ size = 24, color = '#1A1F71' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 11.5V21a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9.5M12 4.5l-7 6.5M12 4.5l7 6.5M3 11.5h18"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const DocumentIcon = ({ size = 24, color = '#1A1F71' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M14 2v6h6"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M9 13h6M9 17h3"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const ChartIcon = ({ size = 24, color = '#1A1F71' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 3v18h18"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M8 17l4-8 4 5 4-3"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 🔹 Bot Icon (Robot Head)
const BotIcon = ({ size = 24, color = '#1A1F71' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x="4"
      y="6"
      width="16"
      height="12"
      rx="2"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle cx="9" cy="10" r="1" fill={color} />
    <Circle cx="15" cy="10" r="1" fill={color} />
    <Path d="M8 14h8" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    <Path
      d="M6 6V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 🔹 Theme Toggle
const ThemeToggle = ({
  isDarkMode,
  onToggle,
}: {
  isDarkMode: boolean;
  onToggle: () => void;
}) => (
  <TouchableOpacity
    style={styles.toggleContainer}
    onPress={onToggle}
    activeOpacity={0.8}
  >
    <View
      style={[
        styles.toggleTrack,
        isDarkMode ? styles.toggleTrackDark : styles.toggleTrackLight,
      ]}
    >
      <View
        style={[
          styles.toggleThumb,
          { transform: [{ translateX: isDarkMode ? 22 : 0 }] },
        ]}
      >
        {isDarkMode ? (
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
            <Path
              d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"
              stroke="#FFFFFF"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </Svg>
        ) : (
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
            <Path
              d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
              stroke="#FFD166"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Circle
              cx="12"
              cy="12"
              r="5"
              stroke="#FFD166"
              strokeWidth="1.5"
              fill="none"
            />
          </Svg>
        )}
      </View>
    </View>
  </TouchableOpacity>
);

// 🔹 StatCard
const StatCard = ({
  title,
  value,
  subtitle,
  accentColor = '#6C5CE7',
  isDarkMode,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  accentColor?: string;
  isDarkMode: boolean;
}) => (
  <View
    style={[
      styles.statCard,
      isDarkMode ? styles.statCardDark : styles.statCardLight,
    ]}
  >
    <View style={[styles.statAccentBar, { backgroundColor: accentColor }]} />
    <View style={styles.statCardContent}>
      <Text
        style={[
          styles.statValue,
          isDarkMode ? styles.textWhite : styles.textDark,
        ]}
      >
        {value}
      </Text>
      <Text
        style={[
          styles.statTitle,
          isDarkMode ? styles.textMuted : styles.textMutedLight,
        ]}
      >
        {title}
      </Text>
      {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
    </View>
  </View>
);

const LockedTabContent = ({
  isDarkMode,
  onSubscribe,
}: {
  isDarkMode: boolean;
  onSubscribe: () => void;
}) => (
  <View
    style={[
      styles.lockedCard,
      isDarkMode ? styles.lockedCardDark : styles.lockedCardLight,
    ]}
  >
    <Text
      style={[
        styles.lockedTitle,
        isDarkMode ? styles.textWhite : styles.textDark,
      ]}
    >
      Detailed Stats Locked
    </Text>
    <Text
      style={[
        styles.lockedMessage,
        isDarkMode ? styles.textMuted : styles.textMutedLight,
      ]}
    >
      Available for Basic and Pro plan subscribers. Upgrade or renew to unlock detailed performance statistics.
    </Text>
    <TouchableOpacity style={styles.primaryButton} onPress={onSubscribe}>
      <Text style={styles.primaryButtonText}>Subscribe Now</Text>
    </TouchableOpacity>
  </View>
);

// 🔹 Paywall Modal
const PaywallModal = ({
  visible,
  onClose,
  navigation,
  isDarkMode,
}: {
  visible: boolean;
  onClose: () => void;
  navigation: any;
  isDarkMode: boolean;
}) => (
  <Modal
    visible={visible}
    transparent={true}
    animationType="fade"
    onRequestClose={onClose}
  >
    <View style={styles.paywallOverlay}>
      <View
        style={[
          styles.paywallContainer,
          isDarkMode
            ? styles.paywallContainerDark
            : styles.paywallContainerLight,
        ]}
      >
        <Svg width={64} height={64} viewBox="0 0 24 24" fill="none">
          <Path
            d="M18 8h-1a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V6a3 3 0 0 0-3-3H9a3 3 0 0 0-3 3v2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h6"
            stroke="#6C5CE7"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
        <Text
          style={[
            styles.paywallTitle,
            isDarkMode ? styles.textWhite : styles.textDark,
          ]}
        >
          Subscribe to Unlock
        </Text>
        <Text
          style={[
            styles.paywallMessage,
            isDarkMode ? styles.textMuted : styles.textMutedLight,
          ]}
        >
          Upgrade to see simplified statistics for you
        </Text>
        <TouchableOpacity
          style={styles.paywallButton}
          onPress={() => {
            onClose();
            navigation.navigate('SubscriptionPlans' as never);
          }}
        >
          <Text style={styles.paywallButtonText}>Subscribe Now</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.paywallCloseButton} onPress={onClose}>
          <Text
            style={[
              styles.paywallCloseText,
              isDarkMode ? styles.textMuted : styles.textMutedLight,
            ]}
          >
            Maybe Later
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

// 🔹 Main Screen
const DashboardScreen = () => {
  const navigation = useNavigation();
  const { isTokenReady, isGuest } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const { subscription, refreshSubscription } = useSubscription();

  // Treat Free plan AND expired subscriptions as restricted (matches backend behavior)
  const isRestrictedPlan =
    !subscription ||
    subscription?.subscriptionPlan?.name === 'Free' ||
    subscription?.status === 'EXPIRED';

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userPropertyCount, setUserPropertyCount] = useState(0);
  const [qualifiedLeadsCount, setQualifiedLeadsCount] = useState(0);
  const [activeTab, setActiveTab] = useState('today');
  const [showPaywall, setShowPaywall] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      // ✅ Also refresh subscription info
      // await refreshSubscription();

      if (isGuest) {
        console.log('👤 Guest Mode: Loading default stats');
        const defaultStats: DashboardStats = {
          today: {
            date: new Date().toISOString(),
            newLeads: 0,
            chatMessages: 0,
            totalLeads: 0,
            leadsByStatus: { NOT_QUALIFIED: 0, MEDIUM: 0, HIGH: 0 }
          },
          overall: {
            totalLeads: 0,
            totalProperties: 0,
            totalUsers: 0,
            totalMessages: 0,
            conversionRate: 0,
            leadsByStatus: { NOT_QUALIFIED: 0, MEDIUM: 0, HIGH: 0 }
          }
        };
        setStats(defaultStats);
        setUserPropertyCount(0);
        setQualifiedLeadsCount(0);
        setLoading(false);
        return;
      }

      const [dashboardStats, profile, userProperties] = await Promise.all([
        apiService.getDashboardStats(),
        apiService.getProfile(),
        apiService.getUserProperties({ page: 1, limit: 1 }),
      ]);

      console.log('📊 Dashboard Stats:', JSON.stringify(dashboardStats, null, 2));
      setStats(dashboardStats);
      setUser(profile.user);
      setUserPropertyCount(userProperties.pagination.total);

      // Safe access to overall.leadsByStatus (Free users won't have this)
      const qualifiedCount =
        (dashboardStats.overall?.leadsByStatus?.MEDIUM || 0) +
        (dashboardStats.overall?.leadsByStatus?.HIGH || 0);
      setQualifiedLeadsCount(qualifiedCount);
    } catch (error) {
      console.error('Error loading dashboard stats:', error);
      // Don't show error screen, just show zeros if failed
      const fallbackStats: DashboardStats = {
        today: {
          date: new Date().toISOString(),
          newLeads: 0,
          chatMessages: 0,
          totalLeads: 0,
          leadsByStatus: { NOT_QUALIFIED: 0, MEDIUM: 0, HIGH: 0 }
        },
        overall: {
          totalLeads: 0,
          totalProperties: 0,
          totalUsers: 0,
          totalMessages: 0,
          conversionRate: 0,
          leadsByStatus: { NOT_QUALIFIED: 0, MEDIUM: 0, HIGH: 0 }
        }
      };
      setStats(fallbackStats);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshSubscription, isTokenReady]);

  useFocusEffect(
    useCallback(() => {
      if (isTokenReady) {
        loadStats();
      }
    }, [isTokenReady, loadStats])
  );


  const onRefresh = () => {
    setRefreshing(true);
    loadStats();
  };

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          isDarkMode ? styles.containerDark : styles.containerLight,
        ]}
      >
        <View style={styles.loadingContainer}>
          <Text
            style={[
              styles.loadingText,
              isDarkMode ? styles.textWhite : styles.textDark,
            ]}
          >
            Loading dashboard...
          </Text>
        </View>
      </View>
    );
  }

  if (!stats) {
    return (
      <View
        style={[
          styles.container,
          isDarkMode ? styles.containerDark : styles.containerLight,
        ]}
      >
        <View style={styles.errorContainer}>
          <Text
            style={[
              styles.errorText,
              isDarkMode ? styles.textWhite : styles.textDark,
            ]}
          >
            No data available
          </Text>
        </View>
      </View>
    );
  }

  const tabs = [
    { key: 'today', label: 'Today' },
    { key: 'mystats', label: 'My Stats' },
    { key: 'thisweek', label: 'This Week' },
    { key: 'overall', label: 'Overall' },
  ];

  return (
    <View
      style={[
        styles.container,
        isDarkMode ? styles.containerDark : styles.containerLight,
      ]}
    >
      <ScrollView
        style={styles.scrollContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={isDarkMode ? '#FFFFFF' : '#6C5CE7'}
            colors={['#4CE8E8', '#6C5CE7']}
          />
        }
      >
        {/* 🔹 Header */}
        <View
          style={[
            styles.header,
            isDarkMode ? styles.headerDark : styles.headerLight,
          ]}
        >
          <View style={styles.headerTop}>
            <Text
              style={[
                styles.headerTitle,
                isDarkMode ? styles.textWhite : styles.textDark,
              ]}
            >
              Dashboard
            </Text>
            <View style={styles.headerActions}>
              <ThemeToggle isDarkMode={isDarkMode} onToggle={toggleTheme} />
              <TouchableOpacity
                style={styles.profileButton}
                onPress={() => navigation.navigate('Profile' as never)}
              >
                {user?.profileImage ? (
                  <Image
                    source={{ uri: user.profileImage }}
                    style={styles.profilePic}
                  />
                ) : (
                  <View
                    style={[
                      styles.profilePic,
                      isDarkMode
                        ? styles.profilePicDark
                        : styles.profilePicLight,
                    ]}
                  >
                    <Text
                      style={[
                        styles.profilePicText,
                        isDarkMode ? styles.textWhite : styles.textWhite,
                      ]}
                    >
                      {user?.email?.charAt(0).toUpperCase() || 'U'}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>
          {/* <Text
            style={[
              styles.headerSubtitle,
              isDarkMode ? styles.textMuted : styles.textMutedLight,
            ]}
          >
            Real Estate CRM Overview
          </Text> */}
        </View>

        {/* 🔹 Segmented Tabs */}
        <View
          style={[
            styles.segmentedControl,
            isDarkMode
              ? styles.segmentedControlDark
              : styles.segmentedControlLight,
          ]}
        >
          {tabs.map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.segmentedTab,
                activeTab === tab.key && styles.activeSegmentedTab,
              ]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text
                style={[
                  styles.segmentedTabText,
                  activeTab === tab.key && styles.activeSegmentedTabText,
                  isDarkMode ? styles.textMuted : styles.textMutedLight,
                  activeTab === tab.key &&
                    !isDarkMode &&
                    styles.activeSegmentedTabTextLight, // 👈 Add this line
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 🔹 Tab Content */}
        {activeTab === 'today' && (
          <View
            style={[
              styles.contentCard,
              isDarkMode ? styles.contentCardDark : styles.contentCardLight,
            ]}
          >
            <Text
              style={[
                styles.cardTitle,
                isDarkMode ? styles.textWhite : styles.textDark,
              ]}
            >
              Today's Performance
            </Text>
            <View style={styles.statsRow3}>
              <StatCard
                title="New Leads"
                value={stats.today.newLeads}
                subtitle="Today"
                accentColor="#4CE8E8"
                isDarkMode={isDarkMode}
              />
              <StatCard
                title="Messages"
                value={stats.today.chatMessages}
                subtitle="Today"
                accentColor="#FF6EC7"
                isDarkMode={isDarkMode}
              />
              <StatCard
                title="Total Leads"
                value={stats.today.totalLeads}
                subtitle="Today"
                accentColor="#4CE8E8"
                isDarkMode={isDarkMode}
              />
            </View>
          </View>
        )}

        {activeTab === 'mystats' && (
          <View
            style={[
              styles.contentCard,
              isDarkMode ? styles.contentCardDark : styles.contentCardLight,
            ]}
          >
            <Text
              style={[
                styles.cardTitle,
                isDarkMode ? styles.textWhite : styles.textDark,
              ]}
            >
              My Stats
            </Text>
            <View style={styles.statsRow2}>
              <StatCard
                title="Properties"
                value={userPropertyCount}
                subtitle="Listed"
                accentColor="#FF6EC7"
                isDarkMode={isDarkMode}
              />
              <StatCard
                title="Qualified Leads"
                value={qualifiedLeadsCount}
                subtitle="Total"
                accentColor="#4CE8E8"
                isDarkMode={isDarkMode}
              />
            </View>
          </View>
        )}

        {activeTab === 'thisweek' &&
          (isRestrictedPlan ? (
            <LockedTabContent
              isDarkMode={isDarkMode}
              onSubscribe={() =>
                navigation.navigate('SubscriptionPlans' as never)
              }
            />
          ) : (
            <View
              style={[
                styles.contentCard,
                isDarkMode ? styles.contentCardDark : styles.contentCardLight,
              ]}
            >
              <Text
                style={[
                  styles.cardTitle,
                  isDarkMode ? styles.textWhite : styles.textDark,
                ]}
              >
                This Week
              </Text>
              <View style={styles.statsRow3}>
                <StatCard
                  title="Leads"
                  value={stats.thisWeek?.leads ?? 0}
                  subtitle="This week"
                  accentColor="#4CE8E8"
                  isDarkMode={isDarkMode}
                />
                <StatCard
                  title="Listed"
                  value={stats.thisWeek?.properties ?? 0}
                  subtitle="Properties"
                  accentColor="#FF6EC7"
                  isDarkMode={isDarkMode}
                />
                <StatCard
                  title="Conversion"
                  value={`${stats.thisWeek?.conversion ?? 0}%`}
                  subtitle="Rate"
                  accentColor="#6C5CE7"
                  isDarkMode={isDarkMode}
                />
              </View>
            </View>
          ))}

        {activeTab === 'overall' &&
          (isRestrictedPlan ? (
            <LockedTabContent
              isDarkMode={isDarkMode}
              onSubscribe={() =>
                navigation.navigate('SubscriptionPlans' as never)
              }
            />
          ) : (
            <View
              style={[
                styles.contentCard,
                isDarkMode ? styles.contentCardDark : styles.contentCardLight,
              ]}
            >
              <Text
                style={[
                  styles.cardTitle,
                  isDarkMode ? styles.textWhite : styles.textDark,
                ]}
              >
                Overall Performance
              </Text>
              <View style={styles.statsRow3}>
                <StatCard
                  title="Total Leads"
                  value={stats.overall?.totalLeads ?? 0}
                  subtitle="All time"
                  accentColor="#4CE8E8"
                  isDarkMode={isDarkMode}
                />
                <StatCard
                  title="Properties"
                  value={stats.overall?.totalProperties ?? 0}
                  subtitle="Listed"
                  accentColor="#FF6EC7"
                  isDarkMode={isDarkMode}
                />
                <StatCard
                  title="Conversion"
                  value={`${stats.overall?.conversionRate ?? 0}%`}
                  subtitle="Rate"
                  accentColor="#6C5CE7"
                  isDarkMode={isDarkMode}
                />
              </View>
            </View>
          ))}


        {/* 🔹 Lead Status Distribution */}
        <View
          style={[
            styles.contentCard,
            isDarkMode ? styles.contentCardDark : styles.contentCardLight,
          ]}
        >
          <Text
            style={[
              styles.cardTitle,
              isDarkMode ? styles.textWhite : styles.textDark,
            ]}
          >
            Lead Status Distribution
          </Text>
          <View
            style={[
              styles.statusList,
              isDarkMode ? styles.statusListDark : styles.statusListLight,
            ]}
          >
            {Object.entries(stats.overall?.leadsByStatus || stats.today.leadsByStatus).map(
              ([status, count], idx, arr) => (
                <View
                  key={status}
                  style={[
                    styles.statusRow,
                    idx === arr.length - 1 && styles.statusRowLast,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      isDarkMode ? styles.textMuted : styles.textMutedLight,
                    ]}
                  >
                    {status.replace('_', ' ').toLowerCase()}
                  </Text>
                  <Text
                    style={[
                      styles.statValue,
                      isDarkMode ? styles.textWhite : styles.textDark,
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              ),
            )}
          </View>
        </View>

        {/* 🔹 Quick Actions */}
        <View
          style={[
            styles.contentCard,
            isDarkMode ? styles.contentCardDark : styles.contentCardLight,
          ]}
        >
          <Text
            style={[
              styles.cardTitle,
              isDarkMode ? styles.textWhite : styles.textDark,
            ]}
          >
            Quick Actions
          </Text>
          <View style={styles.actionsGrid}>
            {[
              { label: 'Properties', Icon: HouseIcon, route: 'Properties' },
              { label: 'Leads', Icon: DocumentIcon, route: 'Leads' },
              {
                label: 'Bot Config',
                Icon: BotIcon,
                route: 'BotConfiguration',
              },
              { label: 'Statistics', Icon: ChartIcon, route: 'Statistics' },
            ].map(action => (
              <TouchableOpacity
                key={action.label}
                style={[
                  styles.actionButton,
                  isDarkMode
                    ? styles.actionButtonDark
                    : styles.actionButtonLight,
                ]}
                onPress={() => navigation.navigate(action.route as never)}
              >
                <action.Icon
                  size={24}
                  color={isDarkMode ? '#FFFFFF' : '#1A1F71'}
                />
                <Text
                  style={[
                    styles.actionText,
                    isDarkMode ? styles.textWhite : styles.textDark,
                  ]}
                >
                  {action.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 🔹 Paywall Modal */}
        <PaywallModal
          visible={showPaywall}
          onClose={() => setShowPaywall(false)}
          navigation={navigation}
          isDarkMode={isDarkMode}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  // 🎨 Global
  container: {
    flex: 1,
  },
  containerDark: {
    backgroundColor: '#2C2F5A',
  },
  containerLight: {
    backgroundColor: '#F8FAFF',
  },
  scrollContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    opacity: 0.8,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    marginBottom: 20,
    opacity: 0.8,
  },
  textWhite: {
    color: '#FFFFFF',
  },
  textDark: {
    color: '#1A1F71',
  },
  textMuted: {
    color: '#B0B8D0',
  },
  textMutedLight: {
    color: '#5C668C',
  },

  // 🔹 Header
  header: {
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 20,
  },
  headerDark: {
    backgroundColor: 'transparent',
  },
  headerLight: {
    backgroundColor: 'transparent',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
  },
  betaText: {
    fontSize: 16,
    fontWeight: '600',
  },
  headerSubtitle: {
    fontSize: 15,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileButton: {
    marginLeft: 12,
  },
  profilePic: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#4CE8E8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profilePicDark: {
    backgroundColor: '#4CE8E8',
  },
  profilePicLight: {
    backgroundColor: '#4CE8E8',
  },
  profilePicText: {
    fontSize: 18,
    fontWeight: '700',
  },

  // 🔹 Theme Toggle — Refined
  toggleContainer: {
    width: 52,
    height: 26,
    justifyContent: 'center',
    marginRight: 12,
  },
  toggleTrack: {
    width: 52,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  toggleTrackDark: {
    backgroundColor: '#4A4E7A',
  },
  toggleTrackLight: {
    backgroundColor: '#E0E6F5',
  },
  toggleThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#6C5CE7',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 2,
  },

  // 🔹 Segmented Tabs
  segmentedControl: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginBottom: 16,
    borderRadius: 16,
    padding: 4,
  },
  segmentedControlDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  segmentedControlLight: {
    backgroundColor: '#E0E6F5',
  },
  segmentedTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 12,
  },
  activeSegmentedTab: {
    backgroundColor: '#6C5CE7',
  },
  segmentedTabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  activeSegmentedTabText: {
    color: '#FFFFFF', // For dark theme
  },
  activeSegmentedTabTextLight: {
    color: '#1A1F71', // For light theme — readable on purple
  },
  // 🔹 Cards
  contentCard: {
    marginHorizontal: 24,
    marginBottom: 16,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  contentCardDark: {
    backgroundColor: '#24274A',
  },
  contentCardLight: {
    backgroundColor: '#FFFFFF',
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 20,
  },

  // 🔹 Stat Cards
  statsRow3: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statsRow2: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    backgroundColor: '#1F2245',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  statCardDark: {
    backgroundColor: '#1F2245',
  },
  statCardLight: {
    backgroundColor: '#F8FAFF',
    borderWidth: 1,
    borderColor: '#EDF0F7',
  },
  statCardContent: {
    alignItems: 'center',
  },
  statAccentBar: {
    height: 4,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  statTitle: {
    fontSize: 12,
    textTransform: 'uppercase',
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  statSubtitle: {
    fontSize: 10,
    color: '#6C5CE7',
    marginTop: 4,
  },

  // 🔹 Lead Status
  statusList: {
    backgroundColor: '#1F2245',
    borderRadius: 16,
    padding: 16,
  },
  statusListDark: {
    backgroundColor: '#1F2245',
  },
  statusListLight: {
    backgroundColor: '#F8FAFF',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  statusRowLast: {
    borderBottomWidth: 0,
  },
  statusText: {
    fontSize: 15,
    textTransform: 'capitalize',
  },

  // 🔹 Quick Actions
  actionsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  actionButton: {
    backgroundColor: '#1F2245',
    borderRadius: 16,
    width: '48%',
    paddingVertical: 20,
    alignItems: 'center',
    marginBottom: 12,
  },
  actionButtonDark: {
    backgroundColor: '#1F2245',
  },
  actionButtonLight: {
    backgroundColor: '#F8FAFF',
    borderWidth: 1,
    borderColor: '#EDF0F7',
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 6,
  },

  // 🔹 Locked/Modal
  lockedCard: {
    backgroundColor: '#24274A',
    marginHorizontal: 24,
    marginBottom: 16,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  lockedCardDark: {
    backgroundColor: '#24274A',
  },
  lockedCardLight: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDF0F7',
  },
  lockedTitle: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  lockedMessage: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  primaryButton: {
    backgroundColor: '#6C5CE7',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  paywallOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  paywallContainer: {
    backgroundColor: '#24274A',
    marginHorizontal: 24,
    marginBottom: 16,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  paywallContainerDark: {
    backgroundColor: '#24274A',
  },
  paywallContainerLight: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDF0F7',
  },
  paywallTitle: {
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 12,
  },
  paywallMessage: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  paywallButton: {
    backgroundColor: '#6C5CE7',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 24,
    width: '100%',
    alignItems: 'center',
    marginBottom: 16,
  },
  paywallButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  paywallCloseButton: {
    padding: 12,
  },
  paywallCloseText: {
    fontSize: 15,
  },
});

export default DashboardScreen;
