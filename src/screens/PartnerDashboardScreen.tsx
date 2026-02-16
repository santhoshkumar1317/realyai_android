import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { apiService } from '../utils/api';
import { useTheme } from '../context/ThemeContext';
import Svg, { Path } from 'react-native-svg';

// SVG Icon Components
const WalletIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M21 18v1c0 1.1-.9 2-2 2H5c-1.11 0-2-.9-2-2V5c0-1.1.89-2 2-2h14c1.1 0 2 .9 2 2v1h-9c-1.11 0-2 .9-2 2v8c0 1.1.89 2 2 2h9zm-9-2h10V8H12v8zm4-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"
      fill={color}
    />
  </Svg>
);

const CashMultipleIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M5 6h14c1.1 0 2 .9 2 2v8c0 1.1-.9 2-2 2H5c-1.1 0-2-.9-2-2V8c0-1.1.9-2 2-2zm7 10c1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3 1.34 3 3 3zm-9-4c0 1.11.89 2 2 2V10c-1.11 0-2 .89-2 2zm16 0c0-1.11-.89-2-2-2v4c1.11 0 2-.89 2-2zM2 4h20v2H2V4zm0 14h20v2H2v-2z"
      fill={color}
    />
  </Svg>
);

const CalendarIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0  24 24">
    <Path
      d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z"
      fill={color}
    />
  </Svg>
);

const AccountGroupIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"
      fill={color}
    />
  </Svg>
);

const AccountCheckIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M9 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0-6c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2zm0 7c-2.67 0-8 1.34-8 4v3h16v-3c0-2.66-5.33-4-8-4zm6.39-2.56l-2.39 2.4-1.06-1.06L10.5 13.22 14.39 17.11 21.61 9.9z"
      fill={color}
    />
  </Svg>
);

const ShareIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"
      fill={color}
    />
  </Svg>
);

export const PartnerDashboardScreen = ({ navigation }: any) => {
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const { isDarkMode } = useTheme();

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await apiService.getPartnerDashboard();
      setDashboardData(response.data);
    } catch (error: any) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF' }]}>
        <ActivityIndicator size="large" color={isDarkMode ? '#6C5CE7' : '#6C5CE7'} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF' }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Wallet Balance Card */}
      <View style={[styles.walletCard, { backgroundColor: isDarkMode ? '#6C5CE7' : '#6C5CE7' }]}>
        <WalletIcon color="#fff" size={32} />
        <Text style={styles.walletLabel}>Wallet Balance</Text>
        <Text style={styles.walletBalance}>
          ${dashboardData?.walletBalance?.toFixed(2) || '0.00'}
        </Text>
        <TouchableOpacity
          style={[styles.requestPayoutButton, { backgroundColor: isDarkMode ? '#FFFFFF' : '#FFFFFF' }]}
          onPress={() => navigation.navigate('RequestPayout')}
        >
          <Text style={[styles.buttonText, { color: '#6C5CE7' }]}>
            Request Payout
          </Text>
        </TouchableOpacity>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <View style={[styles.statCard, { backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF' }]}>
          <CashMultipleIcon color="#4CE8E8" size={24} />
          <Text style={[styles.statValue, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}>
            ${dashboardData?.totalEarnings?.toFixed(2) || '0.00'}
          </Text>
          <Text style={[styles.statLabel, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}>
            Total Earnings
          </Text>
        </View>
        
        <View style={[styles.statCard, { backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF' }]}>
          <CalendarIcon color="#FF6EC7" size={24} />
          <Text style={[styles.statValue, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}>
            ${dashboardData?.thisMonthEarnings?.toFixed(2) || '0.00'}
          </Text>
          <Text style={[styles.statLabel, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}>
            This Month
          </Text>
        </View>
        
        <View style={[styles.statCard, { backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF' }]}>
          <AccountGroupIcon color="#FFD166" size={24} />
          <Text style={[styles.statValue, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}>
            {dashboardData?.totalReferrals || 0}
          </Text>
          <Text style={[styles.statLabel, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}>
            Total Referrals
          </Text>
        </View>
        
        <View style={[styles.statCard, { backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF' }]}>
          <AccountCheckIcon color="#4CE8E8" size={24} />
          <Text style={[styles.statValue, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}>
            {dashboardData?.activeReferrals || 0}
          </Text>
          <Text style={[styles.statLabel, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}>
            Active Referrals
          </Text>
        </View>
      </View>

      {/* Recent Commissions */}
      <View style={[styles.section, { backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF' }]}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}>
            Recent Commissions
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('CommissionHistory')}>
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View>
        {dashboardData?.recentCommissions?.length > 0 ? (
          dashboardData.recentCommissions.map((commission: any) => (
            <View
              key={commission.id}
              style={[
                styles.commissionItem,
                { borderBottomColor: isDarkMode ? '#4A4E7A' : '#EDF0F7' },
              ]}
            >
              <View style={styles.commissionLeft}>
                <Text style={[styles.commissionAmount, { color: '#4CE8E8' }]}>
                  ${commission.amount.toFixed(2)}
                </Text>
                <Text style={[styles.commissionDetail, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}>
                  {commission.planName} • {commission.referredUser}
                </Text>
              </View>
              <View style={styles.commissionRight}>
                <Text style={[styles.commissionType, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}>
                  {commission.commissionType.replace('_', ' ')}
                </Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={[styles.emptyText, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}>
            No commissions yet
          </Text>
        )}
      </View>

      {/* Recent Payouts */}
      <View style={[styles.section, { backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF' }]}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}>
            Recent Payouts
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('PayoutHistory')}>
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View>
        {dashboardData?.recentPayouts?.length > 0 ? (
          dashboardData.recentPayouts.map((payout: any) => (
            <View
              key={payout.id}
              style={[
                styles.payoutItem,
                { borderBottomColor: isDarkMode ? '#4A4E7A' : '#EDF0F7' },
              ]}
            >
              <View style={styles.payoutLeft}>
                <Text style={[styles.payoutAmount, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}>
                  ${payout.amount.toFixed(2)}
                </Text>
                <Text style={[styles.payoutDetail, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}>
                  {payout.paymentMethod}
                </Text>
              </View>
              <View style={styles.payoutRight}>
                <Text style={getPayoutStatusStyle(payout.status, isDarkMode)}>
                  {payout.status}
                </Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={[styles.emptyText, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}>
            No payout requests yet
          </Text>
        )}
      </View>

      {/* Quick Actions */}
      <View style={[styles.section, { backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF' }]}>
        <Text style={[styles.sectionTitle, { color: isDarkMode ? '#FFFFFF' : '#1A1F71', marginBottom: 16 }]}>
          Quick Actions
        </Text>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF' }]}
          onPress={() => navigation.navigate('ReferralScreen')}
        >
          <ShareIcon color={isDarkMode ? '#4CE8E8' : '#6C5CE7'} size={24} />
          <Text style={[styles.actionButtonText, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}>
            Share Referral Link
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const getPayoutStatusStyle = (status: string, isDark: boolean) => {
  let color = isDark ? '#B0B8D0' : '#5C668C';
  
  switch (status) {
    case 'COMPLETED':
      color = '#4CE8E8';
      break;
    case 'PENDING':
      color = '#FFD166';
      break;
    case 'APPROVED':
      color = '#6C5CE7';
      break;
    case 'REJECTED':
    case 'CANCELLED':
      color = '#FF6EC7';
      break;
  }

  return {
    ...styles.payoutStatus,
    color,
  };
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  walletCard: {
    padding: 30,
    margin: 20,
    marginTop: Platform.OS === 'ios' ? 60 : 30,
    borderRadius: 20,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  walletLabel: {
    color: '#fff',
    fontSize: 16,
    marginTop: 12,
    marginBottom: 8,
    opacity: 0.9,
    fontFamily: 'System',
  },
  walletBalance: {
    color: '#fff',
    fontSize: 48,
    fontWeight: 'bold',
    marginBottom: 24,
    fontFamily: 'System',
  },
  requestPayoutButton: {
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  buttonText: {
    fontWeight: '600',
    fontSize: 16,
    fontFamily: 'System',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  statCard: {
    width: '48%',
    padding: 20,
    margin: '1%',
    borderRadius: 16,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 6,
    fontFamily: 'System',
  },
  statLabel: {
    fontSize: 13,
    textAlign: 'center',
    fontFamily: 'System',
  },
  section: {
    margin: 20,
    padding: 20,
    borderRadius: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'System',
  },
  viewAllText: {
    color: '#4CE8E8',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'System',
  },
  commissionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  commissionLeft: {
    flex: 1,
  },
  commissionRight: {
    alignItems: 'flex-end',
  },
  commissionAmount: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
    fontFamily: 'System',
  },
  commissionDetail: {
    fontSize: 13,
    fontFamily: 'System',
  },
  commissionType: {
    fontSize: 11,
    textTransform: 'uppercase',
    fontFamily: 'System',
  },
  payoutItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  payoutLeft: {
    flex: 1,
  },
  payoutRight: {
    alignItems: 'flex-end',
  },
  payoutAmount: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
    fontFamily: 'System',
  },
  payoutDetail: {
    fontSize: 13,
    fontFamily: 'System',
  },
  payoutStatus: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    fontFamily: 'System',
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: 24,
    fontStyle: 'italic',
    fontFamily: 'System',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 12,
    fontFamily: 'System',
  },
});
