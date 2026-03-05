import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  Platform,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useSubscription } from '../context/SubscriptionContext';
import { apiService } from '../utils/api';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

// Paywall Overlay Component — Only shown for Free plan
const PaywallOverlay = ({
  isDarkMode,
  navigation,
}: {
  isDarkMode?: boolean;
  navigation: any;
}) => {
  const top50 = SCREEN_HEIGHT * 0.5;
  const bottom50 = SCREEN_HEIGHT * 0.5;

  return (
    <View style={styles.paywallOverlay}>
      {/* Top 50%: slight tint */}
      <View
        style={[
          styles.overlaySection,
          isDarkMode ? styles.slightBlurDark : styles.slightBlurLight,
          { height: top50 },
        ]}
      />

      {/* Bottom 50%: full tint + message */}
      <View
        style={[
          styles.overlaySection,
          isDarkMode ? styles.fullBlurDark : styles.fullBlurLight,
          { height: bottom50 },
        ]}
      >
        <View style={styles.messageContainer}>
          <Text
            style={[
              styles.messageText,
              isDarkMode ? styles.darkMessageText : styles.lightMessageText,
            ]}
          >
            Statistics & Analytics are available for Basic and Pro plan users. Upgrade to unlock.
          </Text>
          <TouchableOpacity
            style={styles.subscribeButton}
            onPress={() => navigation.navigate('SubscriptionPlans')}
          >
            <Text style={styles.subscribeButtonText}>Subscribe Now</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const StatisticsScreen = () => {
  const navigation = useNavigation();
  const { isDarkMode } = useTheme();
  const { subscription, refreshSubscription } = useSubscription();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<
    'today' | 'week' | 'month'
  >('today');

  const loadStats = useCallback(async () => {
    try {
      setLoading(true);

      let statsData: any = {};

      if (selectedPeriod === 'today') {
        const dailyStats = await apiService.getDailyStats();
        statsData = {
          totalLeads: dailyStats.totalLeads || 0,
          chatMessages: dailyStats.chatMessages || 0,
          newLeads: dailyStats.newLeads || 0,
          leadsByStatus: dailyStats.leadsByStatus || {},
          overall: dailyStats.overall || {
            totalLeads: 0,
            totalProperties: 0,
            conversionRate: 0,
            leadsByStatus: {},
          },
        };
      } else if (selectedPeriod === 'week') {
        const weeklyStats = await apiService.getWeeklyStats();
        statsData = {
          totalLeads: weeklyStats.totalLeads || 0,
          chatMessages: weeklyStats.chatMessages || 0,
          newLeads: weeklyStats.newLeads || 0,
          leadsByStatus: weeklyStats.leadsByStatus || {},
          overall: weeklyStats.overall || {
            totalLeads: 0,
            totalProperties: 0,
            conversionRate: 0,
            leadsByStatus: {},
          },
        };
      } else if (selectedPeriod === 'month') {
        const monthlyStats = await apiService.getMonthlyStats();
        statsData = {
          totalLeads: monthlyStats.totalLeads || 0,
          chatMessages: monthlyStats.chatMessages || 0,
          newLeads: monthlyStats.newLeads || 0,
          leadsByStatus: monthlyStats.leadsByStatus || {},
          overall: monthlyStats.overall || {
            totalLeads: 0,
            totalProperties: 0,
            conversionRate: 0,
            leadsByStatus: {},
          },
        };
      }

      setStats(statsData);
    } catch (error) {
      console.error('Error loading stats:', error);
      Alert.alert('Error', 'Failed to load statistics');
    } finally {
      setLoading(false);
    }
  }, [selectedPeriod]);

  useFocusEffect(
    useCallback(() => {
      refreshSubscription();
      loadStats();
    }, [loadStats, refreshSubscription]),
  );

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
          Loading statistics...
        </Text>
      </View>
    );
  }

  const getPeriodTitle = () => {
    switch (selectedPeriod) {
      case 'today':
        return "Today's Performance";
      case 'week':
        return "This Week's Performance";
      case 'month':
        return "This Month's Performance";
      default:
        return 'Performance';
    }
  };

  const planName = subscription?.subscriptionPlan?.name;
  const isFreePlan = !subscription || planName === 'Free';

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF' },
      ]}
    >
      {/* Wrap scrollable content in relative view for absolute overlay */}
      <View style={styles.relativeWrapper}>
        <ScrollView>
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
              Statistics & Analytics
            </Text>
            <Text
              style={[
                styles.headerSubtitle,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Detailed performance metrics
            </Text>
          </View>

          <View
            style={[
              styles.filterContainer,
              {
                backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
                borderBottomColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
              },
            ]}
          >
            <Text
              style={[
                styles.filterTitle,
                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
              ]}
            >
              Time Period:
            </Text>
            <View style={styles.filterButtons}>
              {[
                { key: 'today', label: 'Today' },
                { key: 'week', label: 'This Week' },
                { key: 'month', label: 'This Month' },
              ].map(period => (
                <TouchableOpacity
                  key={period.key}
                  style={[
                    styles.filterButton,
                    {
                      backgroundColor:
                        selectedPeriod === period.key
                          ? '#6C5CE7'
                          : isDarkMode
                          ? '#2C2F5A'
                          : '#F1F5F9',
                      borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                    },
                  ]}
                  onPress={() =>
                    setSelectedPeriod(period.key as 'today' | 'week' | 'month')
                  }
                >
                  <Text
                    style={[
                      styles.filterButtonText,
                      {
                        color:
                          selectedPeriod === period.key
                            ? '#FFFFFF'
                            : isDarkMode
                            ? '#B0B8D0'
                            : '#5C668C',
                      },
                    ]}
                  >
                    {period.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {stats && (
            <View style={styles.content}>
              {/* Period Summary */}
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
                  {getPeriodTitle()}
                </Text>
                <View style={styles.statsGrid}>
                  <View
                    style={[
                      styles.statCard,
                      {
                        backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF',
                        borderWidth: 1,
                        borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statValue,
                        { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                      ]}
                    >
                      {stats.totalLeads || stats.leads || 0}
                    </Text>
                    <Text
                      style={[
                        styles.statLabel,
                        { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                      ]}
                    >
                      Total Leads
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statCard,
                      {
                        backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF',
                        borderWidth: 1,
                        borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statValue,
                        { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                      ]}
                    >
                      {stats.chatMessages || stats.totalChats || 0}
                    </Text>
                    <Text
                      style={[
                        styles.statLabel,
                        { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                      ]}
                    >
                      Chat Messages
                    </Text>
                  </View>
                  {stats.newLeads !== undefined && (
                    <View
                      style={[
                        styles.statCard,
                        {
                          backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF',
                          borderWidth: 1,
                          borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statValue,
                          { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                        ]}
                      >
                        {stats.newLeads}
                      </Text>
                      <Text
                        style={[
                          styles.statLabel,
                          { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                        ]}
                      >
                        New Leads
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Chat Analysis */}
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
                  Lead Chat Analysis
                </Text>
                <View style={styles.chatStats}>
                  <View
                    style={[
                      styles.chatStatItem,
                      {
                        backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF',
                        borderWidth: 1,
                        borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chatStatValue,
                        { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                      ]}
                    >
                      {stats.chatMessages || stats.totalChats || 0}
                    </Text>
                    <Text
                      style={[
                        styles.chatStatLabel,
                        { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                      ]}
                    >
                      Total Messages
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.chatStatItem,
                      {
                        backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF',
                        borderWidth: 1,
                        borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chatStatValue,
                        { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                      ]}
                    >
                      {stats.totalLeads
                        ? Math.round(
                            (stats.chatMessages || 0) / stats.totalLeads,
                          )
                        : 0}
                    </Text>
                    <Text
                      style={[
                        styles.chatStatLabel,
                        { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                      ]}
                    >
                      Avg per Lead
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.chatStatItem,
                      {
                        backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF',
                        borderWidth: 1,
                        borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chatStatValue,
                        { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                      ]}
                    >
                      {stats.leadsByStatus
                        ? (
                            Object.values(stats.leadsByStatus) as number[]
                          ).reduce((a, b) => a + b, 0)
                        : stats.overall?.leadsByStatus
                        ? (
                            Object.values(
                              stats.overall.leadsByStatus,
                            ) as number[]
                          ).reduce((a, b) => a + b, 0)
                        : 0}
                    </Text>
                    <Text
                      style={[
                        styles.chatStatLabel,
                        { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                      ]}
                    >
                      Active Conversations
                    </Text>
                  </View>
                </View>
              </View>

              {/* Lead Status Distribution */}
              {stats.leadsByStatus &&
                Object.keys(stats.leadsByStatus).length > 0 && (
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
                      Lead Status Distribution
                    </Text>
                    <View
                      style={[
                        styles.statusList,
                        {
                          backgroundColor: isDarkMode ? '#2C2F5A' : '#FFFFFF',
                          borderRadius: 16,
                        },
                      ]}
                    >
                      {Object.entries(stats.leadsByStatus).map(
                        ([status, count]) => (
                          <View
                            key={status}
                            style={[
                              styles.statusItem,
                              {
                                borderBottomWidth: 1,
                                borderBottomColor: isDarkMode
                                  ? '#4A4E7A'
                                  : '#EDF0F7',
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusLabel,
                                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                              ]}
                            >
                              {status.replace('_', ' ')}
                            </Text>
                            <Text
                              style={[
                                styles.statusValue,
                                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                              ]}
                            >
                              {String(count)}
                            </Text>
                          </View>
                        ),
                      )}
                      {/* Remove last border */}
                      <View
                        style={{
                          marginBottom: -1,
                          borderBottomWidth: 0,
                        }}
                      />
                    </View>
                  </View>
                )}

              {/* Overall Metrics */}
              {stats.overall && (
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
                    Overall Metrics
                  </Text>
                  <View style={styles.statsGrid}>
                    <View
                      style={[
                        styles.statCard,
                        {
                          backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF',
                          borderWidth: 1,
                          borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statValue,
                          { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                        ]}
                      >
                        {stats.overall.totalLeads || 0}
                      </Text>
                      <Text
                        style={[
                          styles.statLabel,
                          { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                        ]}
                      >
                        Total Leads
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statCard,
                        {
                          backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF',
                          borderWidth: 1,
                          borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statValue,
                          { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                        ]}
                      >
                        {stats.overall.totalProperties || 0}
                      </Text>
                      <Text
                        style={[
                          styles.statLabel,
                          { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                        ]}
                      >
                        Properties
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statCard,
                        {
                          backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF',
                          borderWidth: 1,
                          borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statValue,
                          { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                        ]}
                      >{`${stats.overall.conversionRate || 0}%`}</Text>
                      <Text
                        style={[
                          styles.statLabel,
                          { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                        ]}
                      >
                        Conversion Rate
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* Paywall overlay — ONLY for Free plan */}
        {isFreePlan && (
          <PaywallOverlay isDarkMode={isDarkMode} navigation={navigation} />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  relativeWrapper: {
    flex: 1,
    position: 'relative',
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
    padding: 20,
    borderBottomWidth: 1,
    marginTop: 25,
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
    marginBottom: 16,
    fontFamily: 'System',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
    marginHorizontal: 5,
    borderRadius: 20,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 6,
    fontFamily: 'System',
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
    fontFamily: 'System',
  },
  statusList: {
    padding: 16,
  },
  statusItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  statusLabel: {
    fontSize: 14,
    textTransform: 'capitalize',
    fontFamily: 'System',
  },
  statusValue: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  filterContainer: {
    padding: 16,
    borderBottomWidth: 1,
  },
  filterTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
    fontFamily: 'System',
  },
  filterButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    flex: 1,
    marginHorizontal: 5,
    alignItems: 'center',
    borderWidth: 1,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'System',
  },
  chatStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  chatStatItem: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
    marginHorizontal: 5,
    borderRadius: 20,
  },
  chatStatValue: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 6,
    fontFamily: 'System',
  },
  chatStatLabel: {
    fontSize: 12,
    textAlign: 'center',
    fontFamily: 'System',
  },

  // ========================
  // PAYWALL OVERLAY STYLES
  // ========================
  paywallOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
  },
  overlaySection: {
    width: '100%',
  },
  slightBlurDark: {
    backgroundColor: 'rgba(44, 47, 90, 0.3)',
  },
  slightBlurLight: {
    backgroundColor: 'rgba(248, 250, 255, 0.4)',
  },
  fullBlurDark: {
    backgroundColor: 'rgba(44, 47, 90, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullBlurLight: {
    backgroundColor: 'rgba(248, 250, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 10,
  },
  messageText: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 20,
    fontFamily: 'System',
  },
  darkMessageText: {
    color: '#FFFFFF',
  },
  lightMessageText: {
    color: '#1A1F71',
  },
  subscribeButton: {
    backgroundColor: '#FF6EC7', // ✅ Updated to theme magenta
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    width: '100%',
    alignItems: 'center',
  },
  subscribeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
});

export default StatisticsScreen;
