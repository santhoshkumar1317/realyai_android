import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { apiService } from '../utils/api';

type RouteParams = {
  SubscriptionDetails: {
    subscription: any;
  };
};

const SubscriptionDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RouteParams, 'SubscriptionDetails'>>();
  const { subscription: initialSubscription } = route.params;
  const { isDarkMode } = useTheme();

  const [subscription, setSubscription] = useState<any>(initialSubscription);
  const [usage, setUsage] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadSubscriptionData = useCallback(async () => {
    try {
      setLoading(true);
      const [subscriptionData, usageData] = await Promise.all([
        apiService.getUserSubscription(),
        apiService.getSubscriptionUsage(),
      ]);

      setSubscription(subscriptionData.subscription);
      console.log(
        'Subscription Plan:',
        subscriptionData.subscription?.subscriptionPlan?.name,
      );
      setUsage(usageData.usage); // Fix: usageData contains { subscription, usage }. We need usageData.usage.
    } catch (error) {
      console.error('Error loading subscription data:', error);
      // Display user-friendly message instead of alert
      // Continue with null subscription - will show "No subscription found"
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubscriptionData();
  }, [loadSubscriptionData]);

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return isDarkMode ? '#10b981' : '#10b981'; // Available green
      case 'inactive':
        return isDarkMode ? '#ef4444' : '#ef4444'; // Sold red
      case 'cancelled':
        return isDarkMode ? '#f59e0b' : '#f59e0b'; // Reserved amber
      case 'trial':
        return isDarkMode ? '#3b82f6' : '#3b82f6';
      default:
        return isDarkMode ? '#B0B8D0' : '#5C668C';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getCurrencySymbol = (currencyCode: string): string => {
    const currencySymbols: { [key: string]: string } = {
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
      'INR': '₹',
      'JPY': '¥',
      'AUD': 'A$',
      'CAD': 'C$',
    };
    return currencySymbols[currencyCode] || currencyCode;
  };

  if (loading) {
    return (
      <View
        style={[
          styles.loadingContainer,
          isDarkMode
            ? styles.darkLoadingContainer
            : styles.lightLoadingContainer,
        ]}
      >
        <ActivityIndicator size="large" color="#6C5CE7" />
        <Text
          style={[
            styles.loadingText,
            isDarkMode ? styles.darkLoadingText : styles.lightLoadingText,
          ]}
        >
          Loading subscription details...
        </Text>
      </View>
    );
  }

  if (!subscription) {
    return (
      <View
        style={[
          styles.errorContainer,
          isDarkMode ? styles.darkErrorContainer : styles.lightErrorContainer,
        ]}
      >
        <Text
          style={[
            styles.errorText,
            isDarkMode ? styles.darkErrorText : styles.lightErrorText,
          ]}
        >
          No subscription found
        </Text>
        <TouchableOpacity
          style={[
            styles.backButton,
            isDarkMode ? styles.darkBackButton : styles.lightBackButton,
          ]}
          onPress={() => navigation.goBack()}
        >
          <Text
            style={[
              styles.backButtonText,
              isDarkMode
                ? styles.darkBackButtonText
                : styles.lightBackButtonText,
            ]}
          >
            Go Back
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={[
        styles.container,
        isDarkMode ? styles.darkContainer : styles.lightContainer,
      ]}
    >
      <View
        style={[
          styles.header,
          isDarkMode ? styles.darkHeader : styles.lightHeader,
        ]}
      >
        <Text
          style={[
            styles.title,
            isDarkMode ? styles.darkTitle : styles.lightTitle,
          ]}
        >
          Subscription Details
        </Text>
        <Text
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(subscription.status) },
          ]}
        >
          {subscription.status?.toUpperCase()}
        </Text>
      </View>

      <View style={styles.content}>
        <View
          style={[
            styles.section,
            isDarkMode ? styles.darkSection : styles.lightSection,
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              isDarkMode ? styles.darkSectionTitle : styles.lightSectionTitle,
            ]}
          >
            Plan Information
          </Text>
          <View style={styles.infoRow}>
            <Text
              style={[
                styles.label,
                isDarkMode ? styles.darkLabel : styles.lightLabel,
              ]}
            >
              Plan:
            </Text>
            <Text
              style={[
                styles.value,
                isDarkMode ? styles.darkValue : styles.lightValue,
              ]}
            >
              {subscription.subscriptionPlan?.name || 'Unknown Plan'}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text
              style={[
                styles.label,
                isDarkMode ? styles.darkLabel : styles.lightLabel,
              ]}
            >
              Billing Cycle:
            </Text>
            <Text
              style={[
                styles.value,
                isDarkMode ? styles.darkValue : styles.lightValue,
              ]}
            >
              {subscription.subscriptionPlan?.billingCycle || 'Monthly'}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text
              style={[
                styles.label,
                isDarkMode ? styles.darkLabel : styles.lightLabel,
              ]}
            >
              Price:
            </Text>
            <Text
              style={[
                styles.value,
                isDarkMode ? styles.darkValue : styles.lightValue,
              ]}
            >
              {getCurrencySymbol(subscription.subscriptionPlan?.currency || 'USD')}
              {subscription.subscriptionPlan?.price || '0'}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.section,
            isDarkMode ? styles.darkSection : styles.lightSection,
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              isDarkMode ? styles.darkSectionTitle : styles.lightSectionTitle,
            ]}
          >
            Subscription Period
          </Text>
          <View style={styles.infoRow}>
            <Text
              style={[
                styles.label,
                isDarkMode ? styles.darkLabel : styles.lightLabel,
              ]}
            >
              Start Date:
            </Text>
            <Text
              style={[
                styles.value,
                isDarkMode ? styles.darkValue : styles.lightValue,
              ]}
            >
              {formatDate(subscription.currentPeriodStart)}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text
              style={[
                styles.label,
                isDarkMode ? styles.darkLabel : styles.lightLabel,
              ]}
            >
              End Date:
            </Text>
            <Text
              style={[
                styles.value,
                isDarkMode ? styles.darkValue : styles.lightValue,
              ]}
            >
              {formatDate(subscription.currentPeriodEnd)}
            </Text>
          </View>
          {subscription.trialEnd && (
            <View style={styles.infoRow}>
              <Text
                style={[
                  styles.label,
                  isDarkMode ? styles.darkLabel : styles.lightLabel,
                ]}
              >
                Trial Ends:
              </Text>
              <Text
                style={[
                  styles.value,
                  isDarkMode ? styles.darkValue : styles.lightValue,
                ]}
              >
                {formatDate(subscription.trialEnd)}
              </Text>
            </View>
          )}
        </View>

        {usage && (
          <View
            style={[
              styles.section,
              isDarkMode ? styles.darkSection : styles.lightSection,
            ]}
          >
            <Text
              style={[
                styles.sectionTitle,
                isDarkMode ? styles.darkSectionTitle : styles.lightSectionTitle,
              ]}
            >
              Usage Statistics
            </Text>
            
            {/* Renewal Message Logic */}
            {(() => {
              const planName = subscription.subscriptionPlan?.name?.toLowerCase();
              
              // ✅ FREE PLAN: Lifetime limits (no monthly reset)
              if (planName === 'free') {
                 const propertiesLimit = usage.properties?.limit || 5;
                 const propertiesUsed = usage.properties?.used || 0;
                 
                 if (propertiesUsed >= propertiesLimit) {
                     return (
                         <View style={[styles.renewalMessageContainer, { backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.2)' : '#FEE2E2' }]}>
                             <Text style={[styles.renewalMessageText, { color: isDarkMode ? '#FCA5A5' : '#DC2626' }]}>
                                 ⚠️ Lifetime limit reached: {propertiesUsed}/{propertiesLimit} properties created.
                                 {'\n'}Upgrade to Basic or Pro for monthly resets and higher limits.
                             </Text>
                         </View>
                     );
                 } else {
                      return (
                         <View style={[styles.renewalMessageContainer, { backgroundColor: isDarkMode ? 'rgba(251, 191, 36, 0.2)' : '#FEF3C7' }]}>
                             <Text style={[styles.renewalMessageText, { color: isDarkMode ? '#FCD34D' : '#D97706' }]}>
                                 Free Plan: {propertiesUsed}/{propertiesLimit} properties used
                                 {'\n'}(Lifetime limit - no monthly reset)
                             </Text>
                         </View>
                     );
                 }
              } 
              
              // ✅ BASIC/PRO PLANS: Monthly reset countdown
              if (planName === 'basic' || planName === 'pro plan' || planName === 'pro') {
                  const now = new Date();
                  
                  // 1. Check if Plan is EXPIRED (Current period end is in the past)
                  // This happens if the backend job hasn't downgraded them yet.
                  if (new Date(subscription.currentPeriodEnd) < now) {
                      return (
                          <View style={[styles.renewalMessageContainer, { backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.2)' : '#FEE2E2' }]}>
                              <Text style={[styles.renewalMessageText, { color: isDarkMode ? '#FCA5A5' : '#DC2626' }]}>
                                  ⚠️ Plan Expired. Usage limits halted.
                                  {'\n'}Please renew to restore access.
                              </Text>
                          </View>
                      );
                  }

                  // 2. Check for scheduled cancellation/downgrade
                  if (subscription.cancelAtPeriodEnd) {
                      return (
                          <View style={[styles.renewalMessageContainer, { backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.2)' : '#FEE2E2' }]}>
                              <Text style={[styles.renewalMessageText, { color: isDarkMode ? '#FCA5A5' : '#DC2626' }]}>
                                  Plan scheduled to switch to Free on {formatDate(subscription.currentPeriodEnd)}.
                              </Text>
                          </View>
                      );
                  }

                  // 3. Calculate Next Reset Date logic (Active Plans Only)
                  // Reset happens monthly.
                  // Anchor is either lastUsageReset OR currentPeriodStart
                  const anchorDate = subscription.lastUsageReset 
                    ? new Date(subscription.lastUsageReset) 
                    : new Date(subscription.currentPeriodStart);
                    
                  // Calculate next month from anchor
                  const nextResetDate = new Date(anchorDate);
                  nextResetDate.setMonth(nextResetDate.getMonth() + 1);
                  
                  // Simple countdown:
                  let timeDiff = nextResetDate.getTime() - now.getTime();
                  // If timeDiff is negative, it means reset is overdue (or happening today).
                  if (timeDiff < 0) timeDiff = 0;
                  
                  const daysRemaining = Math.ceil(timeDiff / (1000 * 3600 * 24));
                  
                  return (
                      <View style={[styles.renewalMessageContainer, { backgroundColor: isDarkMode ? 'rgba(59, 130, 246, 0.2)' : '#DBEAFE' }]}>
                          <Text style={[styles.renewalMessageText, { color: isDarkMode ? '#93C5FD' : '#1D4ED8' }]}>
                              {daysRemaining} days remaining until next monthly reset.
                          </Text>
                      </View>
                  );
              }
              
              return null;
            })()}

            <View style={styles.usageGrid}>
              <View
                style={[
                  styles.usageItem,
                  isDarkMode ? styles.darkUsageItem : styles.lightUsageItem,
                ]}
              >
                <Text
                  style={[
                    styles.usageValue,
                    isDarkMode ? styles.darkUsageValue : styles.lightUsageValue,
                  ]}
                >
                  {usage.properties?.used || 0}
                </Text>
                <Text
                  style={[
                    styles.usageLabel,
                    isDarkMode ? styles.darkUsageLabel : styles.lightUsageLabel,
                  ]}
                >
                  Properties
                </Text>
                <Text
                  style={[
                    styles.usageLimit,
                    isDarkMode ? styles.darkUsageLimit : styles.lightUsageLimit,
                  ]}
                >
                  / {usage.properties?.limit ?? '0'}
                </Text>
              </View>
              <View
                style={[
                  styles.usageItem,
                  isDarkMode ? styles.darkUsageItem : styles.lightUsageItem,
                ]}
              >
                <Text
                  style={[
                    styles.usageValue,
                    isDarkMode ? styles.darkUsageValue : styles.lightUsageValue,
                  ]}
                >
                  {usage.leads?.used || 0}
                </Text>
                <Text
                  style={[
                    styles.usageLabel,
                    isDarkMode ? styles.darkUsageLabel : styles.lightUsageLabel,
                  ]}
                >
                  Leads
                </Text>
                <Text
                  style={[
                    styles.usageLimit,
                    isDarkMode ? styles.darkUsageLimit : styles.lightUsageLimit,
                  ]}
                >
                  / {usage.leads?.limit ?? '0'}
                </Text>
              </View>
              <View
                style={[
                  styles.usageItem,
                  isDarkMode ? styles.darkUsageItem : styles.lightUsageItem,
                ]}
              >
                <Text
                  style={[
                    styles.usageValue,
                    isDarkMode ? styles.darkUsageValue : styles.lightUsageValue,
                  ]}
                >
                  {usage.videoReels?.used || 0}
                </Text>
                <Text
                  style={[
                    styles.usageLabel,
                    isDarkMode ? styles.darkUsageLabel : styles.lightUsageLabel,
                  ]}
                >
                  Video Reels
                </Text>
                <Text
                  style={[
                    styles.usageLimit,
                    isDarkMode ? styles.darkUsageLimit : styles.lightUsageLimit,
                  ]}
                >
                   / {usage.videoReels?.limit ?? '0'}
                </Text>
                {usage.videoReels?.breakdown && (subscription?.subscriptionPlan?.name?.toLowerCase() === 'pro plan' || subscription?.subscriptionPlan?.name?.toLowerCase() === 'pro') && (
                  <Text style={[styles.usageInfo, isDarkMode ? styles.darkUsageLimit : styles.lightUsageLimit, { fontSize: 10, marginTop: 4, textAlign: 'center' }]}>
                    8s:{usage.videoReels.breakdown.s8}/5 | 15s:{usage.videoReels.breakdown.s15}/5
                  </Text>
                )}
              </View>
            </View>
          </View>
        )}

        <View
          style={[
            styles.section,
            isDarkMode ? styles.darkSection : styles.lightSection,
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              isDarkMode ? styles.darkSectionTitle : styles.lightSectionTitle,
            ]}
          >
            Features
          </Text>
          {subscription.subscriptionPlan?.features?.map(
            (feature: string, index: number) => (
              <View key={index} style={styles.featureItem}>
                <Text
                  style={[
                    styles.featureText,
                    isDarkMode
                      ? styles.darkFeatureText
                      : styles.lightFeatureText,
                  ]}
                >
                  ✓ {feature}
                </Text>
              </View>
            ),
          ) || (
            <Text
              style={[
                styles.noFeaturesText,
                isDarkMode
                  ? styles.darkNoFeaturesText
                  : styles.lightNoFeaturesText,
              ]}
            >
              No features listed
            </Text>
          )}
        </View>

        <View style={styles.actions}>
          {/* <TouchableOpacity
            style={[
              styles.actionButton,
              isDarkMode ? styles.darkActionButton : styles.lightActionButton,
            ]}
            onPress={() => navigation.navigate('SubscriptionPlans' as never)}
          >
            <Text
              style={[
                styles.actionButtonText,
                isDarkMode
                  ? styles.darkActionButtonText
                  : styles.lightActionButtonText,
              ]}
            >
              Change Plan
            </Text>
          </TouchableOpacity> */}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  darkContainer: {
    backgroundColor: '#2C2F5A',
  },
  lightContainer: {
    backgroundColor: '#F8FAFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  darkLoadingContainer: {
    backgroundColor: '#2C2F5A',
  },
  lightLoadingContainer: {
    backgroundColor: '#F8FAFF',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  darkLoadingText: {
    color: '#B0B8D0',
  },
  lightLoadingText: {
    color: '#5C668C',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  darkErrorContainer: {
    backgroundColor: '#2C2F5A',
  },
  lightErrorContainer: {
    backgroundColor: '#F8FAFF',
  },
  errorText: {
    fontSize: 16,
    marginBottom: 20,
  },
  darkErrorText: {
    color: '#B0B8D0',
  },
  lightErrorText: {
    color: '#5C668C',
  },
  backButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  darkBackButton: {
    backgroundColor: '#6C5CE7',
  },
  lightBackButton: {
    backgroundColor: '#6C5CE7',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  darkBackButtonText: {
    color: '#FFFFFF',
  },
  lightBackButtonText: {
    color: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    marginTop: 20,
    borderBottomWidth: 1,
  },
  darkHeader: {
    backgroundColor: '#2C2F5A',
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  lightHeader: {
    backgroundColor: '#F8FAFF',
    borderBottomColor: '#EDF0F7',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
  darkTitle: {
    color: '#FFFFFF',
  },
  lightTitle: {
    color: '#1A1F71',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  content: {
    padding: 24,
  },
  section: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 15,
    position: 'relative',
  },
  darkSection: {
    backgroundColor: '#24274A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  lightSection: {
    backgroundColor: '#FFFFFF',
    borderColor: '#EDF0F7',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 15,
  },
  darkSectionTitle: {
    color: '#FFFFFF',
  },
  lightSectionTitle: {
    color: '#1A1F71',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  darkLabel: {
    color: '#B0B8D0',
  },
  lightLabel: {
    color: '#5C668C',
  },
  value: {
    fontSize: 14,
    fontWeight: '500',
  },
  darkValue: {
    color: '#FFFFFF',
  },
  lightValue: {
    color: '#1A1F71',
  },
  usageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  usageItem: {
    alignItems: 'center',
    width: '48%',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
  },
  darkUsageItem: {
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  lightUsageItem: {
    backgroundColor: '#F9FAFB',
  },
  usageValue: {
    fontSize: 24,
    fontWeight: '800',
  },
  darkUsageValue: {
    color: '#6C5CE7',
  },
  lightUsageValue: {
    color: '#6C5CE7',
  },
  usageLabel: {
    fontSize: 12,
    marginTop: 5,
  },
  darkUsageLabel: {
    color: '#B0B8D0',
  },
  lightUsageLabel: {
    color: '#5C668C',
  },
  usageLimit: {
    fontSize: 10,
    marginTop: 2,
  },
  darkUsageLimit: {
    color: '#B0B8D0',
  },
  lightUsageLimit: {
    color: '#5C668C',
  },
  featureItem: {
    paddingVertical: 5,
  },
  featureText: {
    fontSize: 14,
  },
  darkFeatureText: {
    color: '#FFFFFF',
  },
  lightFeatureText: {
    color: '#1A1F71',
  },
  noFeaturesText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  darkNoFeaturesText: {
    color: '#B0B8D0',
  },
  lightNoFeaturesText: {
    color: '#5C668C',
  },
  actions: {
    marginTop: 20,
  },
  actionButton: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  darkActionButton: {
    backgroundColor: '#6C5CE7',
  },
  lightActionButton: {
    backgroundColor: '#6C5CE7',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  darkActionButtonText: {
    color: '#FFFFFF',
  },
  lightActionButtonText: {
    color: '#FFFFFF',
  },
  renewalMessageContainer: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  renewalMessageText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  usageInfo: {
    fontSize: 12,
    fontWeight: '500',
  },
});

export default SubscriptionDetailsScreen;
