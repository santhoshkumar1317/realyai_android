import { StackNavigationProp } from '@react-navigation/stack';

export type RootStackParamList = {
  MainTabs: undefined;
  PropertyDetails: { propertyId: string };
  AddEditProperty: { propertyId?: string };

  // LeadDetails: { leadId: string; channel?: 'telegram' | 'whatsapp' };
  Leads: undefined;
  TelegramLeads: undefined;
  WhatsAppLeads: undefined;
  EmailLeads: undefined;
  BotConfiguration: undefined;
  Statistics: undefined;
  EditProfile: undefined;
  Feedback: undefined;
  Schedules: undefined;
  SubscriptionDetails: { subscription: any };
  SubscriptionPlans: undefined;
  Referral: undefined;
  PartnerDashboard: undefined;
  RequestPayout: undefined;
  CommissionHistory: undefined;
  PayoutHistory: undefined;
  Onboarding: undefined;
  Login: undefined;
  TermsAndConditions: undefined;
};

export type AuthNavigationProp = StackNavigationProp<RootStackParamList>;
