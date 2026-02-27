import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import {
  purchaseUpdatedListener,
  purchaseErrorListener,
  finishTransaction,
  useIAP,
  type Purchase,
  type PurchaseError,
  type Subscription,
} from 'react-native-iap';
import * as RNIap from 'react-native-iap';
import { apiService } from '../utils/api';
import { useTheme } from '../context/ThemeContext';
import { useSubscription } from '../context/SubscriptionContext';


interface SubscriptionPlan {
  id: string;
  name: string;
  price: string;
  billingCycle: string;
  features: string[];
  productId: string;
  googlePlayBasePlanId?: string;
  offerToken?: string;
  storeProduct?: any; // Store the full IAP product
}

// -------------------------------------------------------------------------
// 🔧 CONFIGURATION: YOUR GOOGLE PLAY SUBSCRIPTION ID
// -------------------------------------------------------------------------
// IMPORTANT: Replace 'proplan' with the "Product ID" 
// from your Google Play Console (found at the top of the Subscription page).
// NOT the Base Plan ID (base-plan-month), but the parent Product ID.
const SUBSCRIPTION_PRODUCT_IDS = ['subscription_basic_30d', 'subscription_pro_30d']; 
const APP_VERSION_CODE = 51; // Match your build version

const SubscriptionPlansScreen = () => {
  const navigation = useNavigation();
  const { isDarkMode } = useTheme();
  const { connected, subscriptions, fetchProducts: fetchStoreProducts } = useIAP();
  const { refreshSubscription } = useSubscription();


  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [currentSubscription, setCurrentSubscription] = useState<any>(null);
  const [debugInfo, setDebugInfo] = useState<string>('Init...');

  // Use a ref to track which plan is being purchased, to handle the callback correctly
  const purchasingPlanIdRef = React.useRef<string | null>(null);

  // Refresh data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchSubscriptionPlans();
    }, [])
  );

  // 🔥 Trigger refresh when IAP connection is established
  useEffect(() => {
    if (connected) {
      console.log('🔌 [IAP] Store connected, refreshing plans...');
      fetchSubscriptionPlans();
    }
  }, [connected]);

  const handlePurchaseSuccess = useCallback(
    async (purchase: Purchase) => {
      console.log('✅ Purchase success received:', purchase);
      try {
        // Use the Ref to identify which plan was being purchased
        let purchasedPlan = plans.find(p => p.id === purchasingPlanIdRef.current);
        
        if (!purchasedPlan) {
            console.log('⚠️ Could not find plan by ID ref, trying product ID fallback...');
            purchasedPlan = plans.find(
            plan => plan.productId === purchase.productId,
            );
        }

        if (!purchasedPlan) {
            Alert.alert(
            'Error',
            'Unable to identify purchased plan. Please contact support.',
            );
            return;
        }

        console.log(`✅ Verifying purchase for plan: ${purchasedPlan.name} (${purchasedPlan.id})`);

        // 🔥 PRODUCTION BEST PRACTICE: Verify with backend FIRST before finishing transaction
        const verificationResult = await apiService.verifyGooglePlayPurchase({
            packageName: 'com.realyai.app',
            productId: purchase.productId,
            purchaseToken: purchase.purchaseToken || '',
            subscriptionPlanId: purchasedPlan.id,
        });

        if (verificationResult.success) {
            console.log('✅ Backend verification successful. Finishing store transaction...');
            // ONLY finish transaction after backend confirms success
            await finishTransaction({ purchase, isConsumable: false });

            // IMMEDIATE UPDATE: Update local state so UI reflects new plan instantly
            if (verificationResult.subscription) {
                console.log('🔄 Updating local subscription state...');
                setCurrentSubscription(verificationResult.subscription);
                // GLOBAL REFRESH: Update the overall app state
                refreshSubscription();
            }
          
            Alert.alert('Success', 'Access period updated and limits reset successfully!', [
                { 
                text: 'OK', 
                onPress: () => {
                    navigation.goBack(); 
                } 
                },
            ]);
        } else {
            console.error('❌ Backend verification failed:', verificationResult.message);
            Alert.alert(
                'Error',
                'Purchase verification failed. Please contact support.',
            );
        }
      } catch (error) {
        console.error('❌ Purchase success handling error:', error);
        Alert.alert(
          'Error',
          'Failed to complete purchase. Please contact support.',
        );
      } finally {
        setPurchasing(null);
        purchasingPlanIdRef.current = null;
      }
    },
    [navigation, plans, refreshSubscription],
  );

  const fetchSubscriptionPlans = async () => {
    try {
      setLoading(true); // Show loading indicator while refreshing

      // 1. Fetch Backend Plans & User Subscription
      const [plansResponse, subscriptionResponse] = await Promise.all([
        apiService.getSubscriptionPlans(),
        apiService.getUserSubscription().catch(() => ({ subscription: null })),
      ]);

      setCurrentSubscription(subscriptionResponse.subscription);

      // 2. Fetch Google Play Subscription Details
      let storeSubscriptions: any[] = [];
      try {
        console.log(`🔌 [IAP] Status: ${connected ? 'CONNECTED' : 'NOT CONNECTED'}`);
        if (connected) {
          const productIds = SUBSCRIPTION_PRODUCT_IDS;
          console.log(`🔌 [IAP] Fetching: ${JSON.stringify(productIds)}`);
          
          // Using fetchProducts from hook instead of direct RNIap call for better reactive state
          await fetchStoreProducts({ skus: productIds, type: 'subs' as any });
          // Note: subscriptions state from hook will update. 
          // However, for this immediate effect, we'll try to use the raw return if available or wait for next render.
          // Since we want results NOW, let's keep a direct backup call to check if it's a type mismatch.
          
          try {
             // 🔥 v14+ Replacement for getProducts/getSubscriptions
             console.log(`📦 [IAP] Querying fetchProducts with type='subs'...`);
             const rawSubs = await RNIap.fetchProducts({ skus: productIds, type: 'subs' as any });
             console.log(`📦 [IAP] Results count: ${rawSubs?.length || 0}`);
             
             setDebugInfo(`IDs:${productIds.length} | Found:${rawSubs?.length || 0} | Conn:${connected}`);
             
             if (rawSubs && rawSubs.length > 0) {
                storeSubscriptions = rawSubs;
                rawSubs.forEach((s: any) => console.log(`✅ [IAP] Store: ${s.id} | Offers: ${s.subscriptionOfferDetailsAndroid?.length || 0}`));
             }
          } catch (e: any) {
             console.error(`❌ [IAP] fetchProducts failed:`, e);
             setDebugInfo(`Err:${e.code || '?'}:${e.message.substring(0, 15)}`);
          }
        }
      } catch (iapError: any) {
        console.warn('⚠️ [IAP] Fetch Error:', iapError.message);
      }

      // 3. Map Backend Plans to Store Data
      const transformedPlans: SubscriptionPlan[] = plansResponse.plans.map(
        (plan: any) => {
          // Logic: 
          // 1. Identify valid Product ID (backend or fallback)
          // 2. Identify Offer Token (backend or fallback based on plan name)
          // 3. Find matching Store Product & Offer to get Price
          
          let productId = plan.googlePlayProductId || plan.productId; 
          let basePlanId = plan.googlePlayBasePlanId;
          let offerToken = plan.offerToken;

          // Prevent "Free" plan from grabbing the Google Play Product ID
          // This ensures finding by ID doesn't accidentally pick the Free plan
          if (plan.name.toLowerCase().includes('free') || Number(plan.price) === 0) {
            productId = 'free';
          }

          // 🔥 MANDATORY OVERRIDES: Ensure we always use the correct IDs regardless of backend data
          if (plan.name === 'Basic') {
            productId = 'subscription_basic_30d';
            basePlanId = 'basic-manual';
          } else if (plan.name === 'Pro Plan' || plan.name === 'Pro') {
            productId = 'subscription_pro_30d';
            basePlanId = 'pro-manual';
          }
          
          console.log(`🔍 [DEBUG] Mapping Plan: "${plan.name}" -> ProductID: ${productId}, BasePlanID: ${basePlanId}, BackendToken: ${offerToken}`);

          // Find matching store product (In v14, Product objects use .id)
          const storeProduct = storeSubscriptions.find((sp: any) => (sp.id || sp.productId) === productId);
          
          // Helper function to get currency symbol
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

          // Use currency from backend to display price correctly
          const currencySymbol = getCurrencySymbol(plan.currency || 'USD');
          let localizedPrice = `${currencySymbol}${plan.price}`; // Default fallback with correct currency
          let storeOffer = null;
          
          if (storeProduct) {
            const storeOfferDetails = storeProduct.subscriptionOfferDetailsAndroid || storeProduct.subscriptionOfferDetails;
            
            if (storeOfferDetails && storeOfferDetails.length > 0) {
              // Priority 1: Check for Subscription Offers (Prepaid or Auto-renew)
              // In v14 Android, it's subscriptionOfferDetailsAndroid
              const storeOffer = storeOfferDetails?.find(
                (od: any) => od.offerToken === offerToken || od.basePlanId === basePlanId
              ) || storeOfferDetails?.[0];
              
              if (storeOffer?.pricingPhases?.pricingPhaseList?.length > 0) {
                localizedPrice = storeOffer.pricingPhases.pricingPhaseList[0].formattedPrice;
                // If we found a basePlan/offer token in the store, use it for the purchase
                offerToken = storeOffer.offerToken;
                console.log(`✅ [DEBUG] Found Store Offer for ${plan.name}: ${offerToken.substring(0, 15)}... (Price: ${localizedPrice})`);
              } else {
                console.warn(`⚠️ [DEBUG] Store product found for ${plan.name} but NO pricing phases!`);
              }
            } else {
              console.warn(`⚠️ [DEBUG] Store product found for ${plan.name} but NO subscriptionOfferDetails!`);
            }
          } else {
            console.warn(`⚠️ [DEBUG] No Store Product found for ID: ${productId} (Expected for ${plan.name}). Found IDs: ${storeSubscriptions.map(s => s.id || s.productId).join(', ')}`);
          }

          const features: string[] = [];
          plan.planFeatures.forEach((feature: any) => {
            switch (feature.featureType) {
              case 'PROPERTIES': features.push(`Up to ${feature.maxLimit} Properties`); break;
              case 'LEADS': 
                // For Free plan, specify "Telegram Leads", for paid plans say "Leads (All Channels)"
                if (plan.name === 'Free') {
                  features.push(`Up to ${feature.maxLimit} Telegram Leads`);
                } else {
                  features.push(`Up to ${feature.maxLimit} Leads (All Channels)`);
                }
                break;
              // EMAIL_LEADS feature removed - now using unified LEADS counter
              case 'VIDEO_REELS': 
                if (feature.maxLimit > 0) {
                  features.push(`Up to ${feature.maxLimit} Video Reels`); 
                }
                break;
              case 'SCHEDULES': features.push(`Up to ${feature.maxLimit} Schedules`); break;
            }
          });
          
          if (plan.hasAdvancedAnalytics) features.push('Advanced Analytics');
          if (plan.hasPrioritySupport) features.push('Priority Support');
          if (plan.hasCustomBranding) features.push('Custom Branding');
          if (plan.hasWhiteLabel) features.push('White Label');
          if (plan.hasApiAccess) features.push('API Access');
          if (plan.hasTelegramBot) features.push('Telegram Bot');
          if (plan.hasWhatsappBot) features.push('WhatsApp Bot');
          if (plan.hasEmailIntegration) features.push('Email Integration');
          if (plan.hasAiChat) features.push('AI Chat Support');

          return {
            id: plan.id,
            name: plan.name,
            price: localizedPrice,
            billingCycle: '30 Days',
            features,
            productId: productId,
            offerToken: offerToken, // This is now the REAL token from Google
            storeProduct
          };
        },
      );

      const hasFreePlan = transformedPlans.some(plan => plan.name === 'Free');
      if (!hasFreePlan) {
        transformedPlans.unshift({
          id: 'free',
          name: 'Free Plan',
          price: 'Free',
          billingCycle: 'Forever',
          features: ['Up to 5 Properties', 'Up to 100 Telegram Leads', 'Up to 2 Schedules', 'Telegram Bot', 'AI Chat Support'],
          productId: 'free',
        });
      }

      setPlans(transformedPlans);
    } catch (error) {
      console.error('❌ Error fetching subscription plans:', error);
       
      // Fallback in case of error
      const fallbackPlans: SubscriptionPlan[] = [
        {
          id: '0',
          name: 'Free',
          price: 'Free',
          billingCycle: 'Forever',
          features: [
            'Up to 5 Properties',
            'Up to 100 Telegram Leads',
            'Up to 2 Schedules',
            'Telegram Bot',
            'AI Chat Support',
          ],
          productId: 'free',
        },
        // ... more fallbacks could be added but fetching really shouldn't fail completely
      ];
      if (plans.length === 0) setPlans(fallbackPlans);

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscriptionPlans();
  }, []);

  useEffect(() => {
    const purchaseUpdateSubscription = purchaseUpdatedListener(
      (purchase: Purchase) => {
        handlePurchaseSuccess(purchase);
      },
    );

    const purchaseErrorSubscription = purchaseErrorListener(
      (error: PurchaseError) => {
        setPurchasing(null);
        if ((error as any).code !== 'E_USER_CANCELLED') {
          Alert.alert(
            'Purchase Failed',
            error.message || 'Unable to complete purchase',
          );
        }
      },
    );

    return () => {
      purchaseUpdateSubscription.remove();
      purchaseErrorSubscription.remove();
    };
  }, [handlePurchaseSuccess]);

  const handlePurchase = async (plan: SubscriptionPlan) => {
    const isCurrentPlan = currentSubscription?.subscriptionPlanId === plan.id;
    if (isCurrentPlan && currentSubscription?.status === 'ACTIVE') {
      Alert.alert(
        'Renew Early?',
        `You still have active days on your ${plan.name}. Buying again will reset your limits to zero and add 30 days to your existing period.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Buy Now', onPress: () => initiatePurchase(plan) }
        ]
      );
      return;
    }

    initiatePurchase(plan);
  };

  const initiatePurchase = async (plan: SubscriptionPlan) => {

    if (plan.id === 'free' || plan.productId === 'free') {
      try {
        setPurchasing(plan.id);
        const result = await apiService.activateFreePlan();

        if (result.success) {
          setCurrentSubscription(result.subscription);
          refreshSubscription();
          Alert.alert('Success', 'Free plan activated successfully!', [

            { text: 'OK', onPress: () => navigation.goBack() },
          ]);
        } else {
          Alert.alert('Error', result.error || 'Failed to activate free plan');
        }
      } catch (error) {
        console.error('❌ Free plan activation error:', error);
        Alert.alert('Error', 'Failed to activate free plan. Please try again.');
      } finally {
        setPurchasing(null);
      }

      return;
    }

    if (!connected) {
      Alert.alert('Error', 'Not connected to Play Store. Please try again.');
      return;
    }

    try {
      setPurchasing(plan.id);
      purchasingPlanIdRef.current = plan.id;
      
      console.log(`🚀 Initiating subscription purchase for: ${plan.productId}`);
      
      // 🛡️ SAFETY CHECK: Ensure offerToken exists for Android
      // react-native-iap v14+ requires offerToken for subscriptions on Android.
      // If we don't have one, the app will crash with "Value is undefined, expected a String".
      let finalOfferToken = plan.offerToken;

      if (Platform.OS === 'android' && !finalOfferToken) {
        console.warn('⚠️ Missing offerToken in plan object, searching in storeProduct fallback...');
        
        if (plan.storeProduct?.subscriptionOfferDetails?.length > 0) {
          // Attempt to find the first available offer token for this product
          finalOfferToken = plan.storeProduct.subscriptionOfferDetails[0].offerToken;
          console.log(`✨ Found fallback offerToken: ${finalOfferToken?.substring(0, 15)}...`);
        }
      }

      if (Platform.OS === 'android' && !finalOfferToken) {
        console.error(`❌ CRITICAL: No offerToken found for Android subscription: ${plan.productId}`);
        
        // ✨ DEVELOPMENT MODE SIMULATION
        if (__DEV__) {
          Alert.alert(
            'Development Mode',
            'Subscription purchases require a signed Release build and Play Store connection. Would you like to simulate a successful purchase for testing?',
            [
              { text: 'Cancel', style: 'cancel', onPress: () => setPurchasing(null) },
              {
                text: 'Simulate Purchase',
                onPress: async () => {
                  try {
                    console.log('🧪 Simulating successful purchase...');
                    const mockPurchaseToken = `mock_token_${Date.now()}`;
                    const verificationResult = await apiService.verifyGooglePlayPurchase({
                      packageName: 'com.realyai.app',
                      productId: plan.productId,
                      purchaseToken: mockPurchaseToken,
                      subscriptionPlanId: plan.id,
                    });
                    
                    if (verificationResult.success) {
                      Alert.alert('Success', 'Test subscription activated via simulation!');
                      refreshSubscription();
                      navigation.goBack();
                    } else {
                      Alert.alert('Error', `Simulation verification failed: ${verificationResult.message}`);
                    }
                  } catch (error) {
                    Alert.alert('Error', 'Mock purchase failed');
                  } finally {
                    setPurchasing(null);
                  }
                },
              },
            ]
          );
          return;
        }

        const storeProductFound = !!plan.storeProduct;
        const offerDetailsCount = plan.storeProduct?.subscriptionOfferDetails?.length || 0;
        
        Alert.alert(
          'Plan Configuration Error',
          `Product ID: ${plan.productId}\n` +
          `Store Connection: ${connected ? 'Connected' : 'Disconnected'}\n` +
          `Store Product Found: ${storeProductFound ? 'Yes' : 'No'}\n` +
          `Offers Available: ${offerDetailsCount}\n\n` +
          'To test real subscriptions:\n' +
          '1. Ensure Active Base Plan in Play Console.\n' +
          '2. Ensure Account is a License Tester.\n' +
          '3. Device must have Google Play Store logged in.',
          [{ text: 'OK', onPress: () => setPurchasing(null) }]
        );
        return;
      }

      console.log(`🎫 Using Offer Token: ${finalOfferToken?.substring(0, 20)}...`);
      
      // 🔥 IMPORTANT: react-native-iap v14+ uses requestPurchase for BOTH products AND subscriptions
      // For subscriptions, use type: 'subs' with platform-specific request params
      await RNIap.requestPurchase({
        type: 'subs',
        request: {
          android: {
            skus: [plan.productId],
            subscriptionOffers: [
              {
                sku: plan.productId,
                offerToken: finalOfferToken!,
              },
            ],
          },
          ios: {
            sku: plan.productId,
          },
        },
      });
    } catch (error: any) {
      console.error('❌ Purchase error:', error);
      setPurchasing(null);
      if ((error as any).code !== 'E_USER_CANCELLED') {
        Alert.alert(
          'Purchase Failed',
          error.message ||
            'An error occurred while processing your purchase. Please try again.',
        );
      }
    }
  };

  const renderPlanCard = (plan: SubscriptionPlan) => {
    const isCurrentPlan = currentSubscription?.subscriptionPlanId === plan.id;
    const isFreePlan = plan.id === 'free' || plan.productId === 'free';
    const isProPlan = plan.name.toLowerCase().includes('pro');

    return (
      <View
        key={plan.id}
        style={[
          styles.planCard,
          {
            backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
            borderRadius: 20,
            ...Platform.select({
              ios: {
                shadowColor: isDarkMode ? '#000' : '#000',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: isDarkMode ? 0.25 : 0.08,
                shadowRadius: 16,
              },
              android: {
                elevation: isDarkMode ? 6 : 4,
              },
            }),
          },
        ]}
      >
        <View style={styles.planHeader}>
          <Text
            style={[
              styles.planName,
              {
                color: isDarkMode ? '#FFFFFF' : '#1A1F71',
                fontWeight: isProPlan ? '800' : '700',
              },
            ]}
          >
            {plan.name}
          </Text>
          <Text
            style={[
              styles.planPrice,
              {
                color: isFreePlan
                  ? '#10B981'
                  : isProPlan
                  ? '#4CE8E8'
                  : '#6C5CE7',
              },
            ]}
          >
            {plan.price}
          </Text>
          <Text
            style={[
              styles.billingCycle,
              { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
            ]}
          >
            {isFreePlan
              ? 'Free Forever'
              : `for ${plan.billingCycle}`}
          </Text>
        </View>

        <View style={styles.featuresContainer}>
          {plan.features.map((feature, index) => (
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

        {isCurrentPlan ? (
          // Current Plan - Just show badge (no payment button)
          <View
            style={[styles.currentPlanBadge, { backgroundColor: '#10B981' }]}
          >
            <Text style={styles.currentPlanBadgeText}>✓ Current Plan</Text>
          </View>
        ) : isFreePlan ? (
          // Free plan but NOT current - Show activate button
          <TouchableOpacity
            style={[
              styles.purchaseButton,
              styles.freePlanButton,
              purchasing === plan.id && styles.purchaseButtonDisabled,
            ]}
            onPress={() => handlePurchase(plan)}
            disabled={purchasing !== null}
          >
            {purchasing === plan.id ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text
                style={[styles.purchaseButtonText, styles.freePlanButtonText]}
              >
                Activate Free Plan
              </Text>
            )}
          </TouchableOpacity>
        ) : (
          // Paid plan and NOT current - Show buy button
          <TouchableOpacity
            style={[
              styles.purchaseButton,
              {
                backgroundColor: purchasing === plan.id ? '#9C94F0' : '#6C5CE7',
              },
              purchasing === plan.id && styles.purchaseButtonDisabled,
            ]}
            onPress={() => handlePurchase(plan)}
            disabled={purchasing !== null || !connected}
          >
            {purchasing === plan.id ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.purchaseButtonText}>Buy Next 30 Days</Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    );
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
          Loading subscription plans...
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
          style={[styles.title, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}
        >
          Choose Your Plan
        </Text>
        <Text
          style={[
            styles.subtitle,
            { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
          ]}
        >
          Select the perfect plan for your business needs
        </Text>
      </View>

      <View style={styles.plansContainer}>{plans.map(renderPlanCard)}</View>

      <View
        style={[
          styles.footer,
          { backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF' },
        ]}
      >
        <Text
          style={[
            styles.footerText,
            { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
          ]}
        >
          All payments provide 30 days of access. Monthly quotas reset upon payment.
          {"\n"}This plan does NOT auto-renew.
        </Text>
      </View>
      <TouchableOpacity 
        onPress={() => fetchSubscriptionPlans()}
        style={{ padding: 10 }}
      >
        <Text style={{ 
          fontSize: 10, 
          color: isDarkMode ? '#888' : '#666', 
          textAlign: 'center', 
          fontFamily: 'System',
          textDecorationLine: 'underline'
        }}>
          V:{APP_VERSION_CODE} | {debugInfo} | Hook:{subscriptions.length} | Tap to Refresh
        </Text>
      </TouchableOpacity>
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
    padding: 24,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 8,
    fontFamily: 'System',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    fontFamily: 'System',
  },
  plansContainer: {
    padding: 16,
  },
  planCard: {
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
  },
  planHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  planName: {
    fontSize: 22,
    marginBottom: 12,
    fontFamily: 'System',
  },
  planPrice: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 8,
    fontFamily: 'System',
  },
  billingCycle: {
    fontSize: 14,
    fontFamily: 'System',
  },
  featuresContainer: {
    marginBottom: 24,
  },
  featureItem: {
    paddingVertical: 6,
  },
  featureText: {
    fontSize: 15,
    fontFamily: 'System',
  },
  purchaseButton: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  purchaseButtonDisabled: {
    opacity: 0.7,
  },
  purchaseButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  freePlanButton: {
    backgroundColor: '#10B981',
  },
  freePlanButtonText: {
    color: '#FFFFFF',
  },
  currentPlanBadge: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  currentPlanBadgeText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  footer: {
    padding: 24,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    textAlign: 'center',
    fontFamily: 'System',
  },
});

export default SubscriptionPlansScreen;
