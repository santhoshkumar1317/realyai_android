import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { apiService } from '../utils/api';
import { useAuth } from '../auth/AuthContext';

interface SubscriptionContextType {
  subscription: any;
  usage: {
    properties: { current: number; limit: number; isLimited: boolean };
    leads: { current: number; limit: number; isLimited: boolean };
    videoReels: { current: number; limit: number; isLimited: boolean };
    schedules: { current: number; limit: number; isLimited: boolean };
  };
  refreshSubscription: () => Promise<void>;
  isLoading: boolean;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export const SubscriptionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isLoggedIn } = useAuth();
  const [subscription, setSubscription] = useState<any>(null);
  const [usage, setUsage] = useState<SubscriptionContextType['usage']>({
    properties: { current: 0, limit: 0, isLimited: false },
    leads: { current: 0, limit: 0, isLimited: false },
    videoReels: { current: 0, limit: 0, isLimited: false },
    schedules: { current: 0, limit: 0, isLimited: false },
  });
  const [isLoading, setIsLoading] = useState(true);

  const refreshSubscription = useCallback(async () => {
    if (!isLoggedIn) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const [subscriptionData, propertiesData, leadsData, videoReelsData, schedulesData] = await Promise.all([
        apiService.getUserSubscription(),
        apiService.getUserProperties({ page: 1, limit: 1 }), // Just need metadata
        apiService.getWhatsAppLeads({ page: 1, limit: 1 }),
        apiService.getUserVideoReels({ page: 1, limit: 1 }),
        apiService.getAllSchedules({ page: 1, limit: 1 }),
      ]);

      setSubscription(subscriptionData.subscription);
      
      setUsage({
        properties: {
          current: propertiesData.visibility?.totalCountInDb || 0,
          limit: propertiesData.visibility?.visibilityLimit || 0,
          isLimited: propertiesData.visibility?.isLimited || false,
        },
        leads: {
          current: leadsData.visibility?.totalCountInDb || 0,
          limit: leadsData.visibility?.visibilityLimit || 0,
          isLimited: leadsData.visibility?.isLimited || false,
        },
        videoReels: {
          current: videoReelsData.visibility?.totalCountInDb || 0,
          limit: videoReelsData.visibility?.visibilityLimit || 0,
          isLimited: videoReelsData.visibility?.isLimited || false,
        },
        schedules: {
          current: schedulesData.visibility?.totalCountInDb || 0,
          limit: schedulesData.visibility?.visibilityLimit || 0,
          isLimited: schedulesData.visibility?.isLimited || false,
        },
      });

      // Console the plan and restrictions
      const plan = subscriptionData.subscription?.subscriptionPlan;
      if (plan) {
        console.log('----------------------------------------');
        console.log('CURRRENT SUBSCRIPTION PLAN:', plan.name.toUpperCase());
        console.log('PLAN ID:', plan.id);
        
        console.log('\n--- FEATURE RESTRICTIONS ---');
        plan.planFeatures?.forEach((feat: any) => {
          console.log(`${feat.featureType}: Max ${feat.maxLimit}`);
        });

        console.log('\n--- CORE FEATURES ---');
        console.log('WhatsApp Bot:', plan.hasWhatsappBot ? '✅ YES' : '❌ NO');
        console.log('AI Chat:', plan.hasAiChat ? '✅ YES' : '❌ NO');
        console.log('Email Integration:', plan.hasEmailIntegration ? '✅ YES' : '❌ NO');
        console.log('Telegram Bot:', plan.hasTelegramBot ? '✅ YES' : '❌ NO');
        console.log('Priority Support:', plan.hasPrioritySupport ? '✅ YES' : '❌ NO');
        console.log('Advanced Analytics:', plan.hasAdvancedAnalytics ? '✅ YES' : '❌ NO');
        console.log('----------------------------------------');
      }
    } catch (error) {
      console.error('Error refreshing subscription:', error);
    } finally {
      setIsLoading(false);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    refreshSubscription();
  }, [refreshSubscription]);

  return (
    <SubscriptionContext.Provider value={{
      subscription,
      usage,
      refreshSubscription,
      isLoading
    }}>
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscription = (): SubscriptionContextType => {
  const context = useContext(SubscriptionContext);
  if (context === undefined) {
    throw new Error('useSubscription must be used within a SubscriptionProvider');
  }
  return context;
};