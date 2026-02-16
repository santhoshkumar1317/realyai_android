import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import auth from '@react-native-firebase/auth';

// Production URL (currently returning 503)
const API_BASE_URL = 'https://backend.realyai.io/api';


// Types for API responses
export interface User {
  id: string;
  userId: string;
  username: string;
  companyName: string;
  companyAddress?: {
    street?: string;
    area?: string;
    city: string;
    state: string;
    country: string;
    pincode?: string;
  };
  phoneNumber: string;
  email: string;
  profileImage?: string;
  telegramBotActive?: boolean;
  whatsappBotActive?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Property {
  id: string;
  userId: string;
  locationId: string;
  images: string[];
  videos?: any[];
  description: string;
  pricePerSqft: number;
  totalPrice?: number;
  contactInfo: string;
  propertyType?: string;
  area?: number;
  bedrooms?: number;
  bathrooms?: number;
  features?: any[];
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'UNDER_MAINTENANCE';
  mainImageIndex?: number;
  amenities?: any[];
  floorPlan?: string;
  virtualTour?: string;
  isActive: boolean;
  isFeatured: boolean;
  viewCount: number;
  lastViewed?: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    username: string;
    companyName: string;
  };
  location?: Location;
}

export interface Lead {
  id: string;
  telegramUserId?: string;
  whatsappUserId?: string;
  email?: string;
  name?: string;
  phoneNumber?: string;
  budget?: number;
  expectations?: string;
  status: 'NOT_QUALIFIED' | 'MEDIUM' | 'HIGH';
  language: string;
  createdAt: string;
  updatedAt: string;
  followUpStatus?: string;
  lastInteraction?: string;
  chatHistory?: ChatMessage[];
  followUps?: FollowUp[];
  isAiEnabled?: boolean;
}

export interface ChatMessage {
  id: string;
  telegramUserId?: string;
  leadId?: string;
  message: string;
  response?: string;
  messageType: string;
  direction?: string;
  language: string;
  timestamp: string;
  sentAt?: string;
  subject?: string;
}

export interface FollowUp {
  id: string;
  leadId: string;
  activity: string;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  today: {
    date: string;
    totalLeads: number;
    newLeads: number;
    chatMessages: number;
    leadsByStatus: Record<string, number>;
  };
  thisWeek?: {
    leads: number;
    newLeads: number;
    chatMessages: number;
    properties: number;
    conversion: number;
  };
  thisMonth?: {
    leads: number;
    newLeads: number;
    chatMessages: number;
    properties: number;
    conversion: number;
  };
  overall?: {
    totalLeads: number;
    totalProperties: number;
    totalUsers: number;
    totalMessages: number;
    conversionRate: number;
    leadsByStatus: Record<string, number>;
  };
  recentActivity?: {
    leads: Lead[];
    chats: ChatMessage[];
  };
}

export interface Location {
  id: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  createdAt: string;
  updatedAt: string;
  _count?: {
    properties: number;
  };
}

export interface VideoReel {
  id: string;
  userId: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  prompt: string;
  image1: string;
  image2: string;
  image3?: string;
  videoUrl?: string;
  videoData?: string;
  videoFormat?: string;
  videoDuration?: number;
  videoSize?: number;
  modelUsed?: string;
  aspectRatio?: string;
  estimatedCost?: number;
  generationTime?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    username: string;
    companyName: string;
  };
  location?: Location;
}

export class ApiService {
  private token: string | null = null;

  async setToken(token: string) {
    this.token = token;
    await AsyncStorage.setItem('auth_token', token);
    console.log('Token set in AsyncStorage:', token.substring(0, 20) + '...');
  }

  async getToken(): Promise<string | null> {
    if (!this.token) {
      this.token = await AsyncStorage.getItem('auth_token');
      console.log(
        'Token retrieved from AsyncStorage:',
        this.token ? this.token.substring(0, 20) + '...' : 'null',
      );
    }
    return this.token;
  }

  async clearToken() {
    this.token = null;
    await AsyncStorage.removeItem('auth_token');
  }

  async updateFCMToken(data: { fcmToken: string; deviceType?: string; deviceId?: string | null; isActive?: boolean }) {
    return this.request('/auth/fcm-token', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Admin Broadcast Notification Endpoints
  async sendBroadcast(data: { title: string; body: string; data?: any }) {
    return this.request('/admin/notifications/broadcast', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getBroadcastHistory() {
    return this.request('/admin/notifications/broadcast/history', {
      method: 'GET',
    });
  }

  private async refreshTokenIfNeeded(): Promise<void> {
    try {
      const currentUser = auth().currentUser;
      if (currentUser) {
        const freshToken = await currentUser.getIdToken(true);
        await this.setToken(freshToken);
        console.log('Token refreshed successfully, new token set');
      }
    } catch (error) {
      console.error('Error refreshing token:', error);
      throw error;
    }
  }

  private async request(
    endpoint: string,
    options: any = {},
    retryCount: number = 0,
  ): Promise<any> {
    const url = `${API_BASE_URL}${endpoint}`;
    let token = await this.getToken();

    if (!token && !endpoint.includes('/auth/')) {
      throw {
        status: 401,
        message: 'Authentication required',
      };
    }

    const headers: any = {
      'Content-Type': 'application/json',
      'X-Firebase-Locale': 'en',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    };

    try {
      const response = await axios({
        url,
        method: options.method || 'GET',
        headers,
        data: options.body,
        params: options.params,
        timeout: 30000,
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        const status = error.response.status;
        const message =
          error.response.data?.message ||
          error.response.data?.error ||
          error.message;

        // Only retry token refresh once per request
        if (
          status === 401 &&
          !endpoint.includes('/auth/') &&
          retryCount === 0
        ) {
          try {
            console.log('🔄 Token expired, attempting refresh...');
            await this.refreshTokenIfNeeded();
            const newToken = await this.getToken();

            if (newToken && newToken !== token) {
              console.log('✅ Token refreshed, retrying request...');
              // Retry the request with new token (increment retry count)
              return this.request(endpoint, options, retryCount + 1);
            }
          } catch (refreshError) {
            console.error('❌ Token refresh failed:', refreshError);
          }
        }

        // If we get 401 again after retry, or it's not a 401, clear token and throw
        if (status === 401 && !endpoint.includes('/auth/')) {
          console.log('❌ Authentication failed, clearing token');
          await this.clearToken();
          throw {
            status: 401,
            message: 'Authentication failed. Please log in again.',
          };
        }

        throw {
          status,
          message,
        };
      }

      console.error('Network error:', error);
      throw {
        status: 0,
        message: 'Network error - please check your connection',
      };
    }
  }

  // Auth endpoints
  async signIn(email: string, password: string) {
    const response = await this.request('/auth/signin', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (response.token) {
      await this.setToken(response.token);
    }
    return response;
  }

  async signUp(userData: {
    username: string;
    companyName: string;
    phoneNumber: string;
    email: string;
    password: string;
  }) {
    const response = await this.request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    if (response.token) {
      await this.setToken(response.token);
    }
    return response;
  }

  async getProfile(): Promise<{ user: User }> {
    return this.request('/auth/profile');
  }

  async createProfile(profileData: {
    firebaseUid: string;
    email: string | null;
    username: string;
    companyName: string;
    phoneNumber: string;
    referralCode?: string;
    fcmToken?: string;
    deviceType?: string;
    deviceId?: string;
  }) {
    return this.request('/auth/create-profile', {
      method: 'POST',
      body: JSON.stringify(profileData),
    });
  }

  async verifyToken(fcmToken?: string, deviceType?: string, deviceId?: string) {
    return this.request('/auth/verify-token', {
      method: 'POST',
      body: JSON.stringify({ fcmToken, deviceType, deviceId }),
    });
  }

  async updateProfile(updates: Partial<User>) {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async checkUserExists(firebaseUid: string): Promise<{ exists: boolean }> {
    // Make direct request without auth for this endpoint
    const url = `${API_BASE_URL}/auth/check-user/${firebaseUid}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Firebase-Locale': 'en',
      },
    });

    if (!response.ok) {
      throw {
        status: response.status,
        message: 'Failed to check user existence',
      };
    }

    return response.json();
  }

  // Properties endpoints
  async getProperties(
    params?: any,
  ): Promise<{ properties: Property[]; pagination: any; visibility?: { totalCountInDb: number; visibilityLimit: number; isLimited: boolean } }> {
    return this.request('/properties', { params });
  }

  async getPropertyById(id: string): Promise<{ property: Property }> {
    return this.request(`/properties/${id}`);
  }

  async createProperty(
    propertyData: Partial<Property>,
  ): Promise<{ property: Property }> {
    return this.request('/properties', {
      method: 'POST',
      body: JSON.stringify(propertyData),
    });
  }

  async updateProperty(
    id: string,
    updates: Partial<Property>,
  ): Promise<{ property: Property }> {
    return this.request(`/properties/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteProperty(id: string) {
    return this.request(`/properties/${id}`, {
      method: 'DELETE',
    });
  }

  async getUserProperties(
    params?: any,
  ): Promise<{ 
    properties: Property[]; 
    pagination: any; 
    visibility?: { totalCountInDb: number; visibilityLimit: number; isLimited: boolean } 
  }> {
    return this.request('/properties/user', { params });
  }

  // Leads endpoints
  async getLeads(params?: any): Promise<{ 
    leads: Lead[]; 
    pagination: any;
    visibility?: { totalCountInDb: number; visibilityLimit: number; isLimited: boolean }
  }> {
    const profile = await this.getProfile();
    const userId = profile.user.userId || profile.user.id;
    console.log('[API] getLeads - userId:', userId);

    // Get leads from all channels for the user
    const [telegramResponse, whatsappResponse, emailResponse] = await Promise.all([
      this.request(`/omni-channel/leads/${userId}`, {
        params: { ...params, channel: 'TELEGRAM' },
      }).catch(() => ({ leads: [] })),
      this.request(`/omni-channel/leads/${userId}`, {
        params: { ...params, channel: 'WHATSAPP' },
      }).catch(() => ({ leads: [] })),
      this.request(`/omni-channel/leads/${userId}`, {
        params: { ...params, channel: 'EMAIL' },
      }).catch(() => ({ leads: [] })),
    ]);

    const telegramLeads = telegramResponse.leads || [];
    const whatsappLeads = whatsappResponse.leads || [];
    const emailLeads = emailResponse.leads || [];

    // Combine and sort by last interaction
    const allLeads = [...telegramLeads, ...whatsappLeads, ...emailLeads].sort(
      (a, b) =>
        new Date(b.lastMessageAt || b.updatedAt || b.createdAt).getTime() -
        new Date(a.lastMessageAt || a.updatedAt || a.createdAt).getTime(),
    );

    // Apply pagination if needed
    const page = params?.page || 1;
    const limit = params?.limit || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedLeads = allLeads.slice(startIndex, endIndex);

    return {
      leads: paginatedLeads,
      pagination: {
        total: allLeads.length,
        page,
        limit,
        pages: Math.ceil(allLeads.length / limit),
      },
      visibility: telegramResponse.visibility || whatsappResponse.visibility || emailResponse.visibility,
    };
  }

  async getLeadById(id: string): Promise<{ lead: Lead }> {
    return this.request(`/leads/${id}`);
  }

  async createLead(leadData: Partial<Lead>) {
    return this.request('/leads', {
      method: 'POST',
      body: JSON.stringify(leadData),
    });
  }

  async updateLead(id: string, updates: Partial<Lead>) {
    return this.request(`/leads/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteLead(id: string) {
    return this.request(`/leads/${id}`, {
      method: 'DELETE',
    });
  }

  // Stats endpoints
  async getDashboardStats(): Promise<DashboardStats> {
    return this.request('/stats/dashboard');
  }

  async getDailyStats(params?: any) {
    return this.request('/stats/daily', { params });
  }

  async getWeeklyStats(params?: any) {
    return this.request('/stats/weekly', { params });
  }

  async getMonthlyStats(params?: any) {
    return this.request('/stats/monthly', { params });
  }

  // Location endpoints
  async getLocations(
    params?: any,
  ): Promise<{ locations: Location[]; pagination: any }> {
    return this.request('/locations', { params });
  }

  async createLocation(locationData: any): Promise<{ location: Location }> {
    return this.request('/locations', {
      method: 'POST',
      body: JSON.stringify(locationData),
    });
  }

  async updateLocation(
    id: string,
    updates: any,
  ): Promise<{ location: Location }> {
    return this.request(`/locations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteLocation(id: string) {
    return this.request(`/locations/${id}`, {
      method: 'DELETE',
    });
  }

  // Subscription endpoints
  async getUserSubscription(): Promise<{ subscription: any }> {
    return this.request('/subscription/user');
  }

  async getSubscriptionUsage(): Promise<{ subscription: any; usage: any }> {
    return this.request('/subscription/usage');
  }

  async getSubscriptionPlans(): Promise<{ plans: any[] }> {
    return this.request('/subscription/plans');
  }

  // Referral endpoints
  async getOrCreateReferralCode(): Promise<any> {
    return this.request('/referral/code');
  }

  async getReferralStats(): Promise<any> {
    return this.request('/referral/stats');
  }

  async validateReferralCode(referralCode: string): Promise<any> {
    return this.request('/referral/validate', {
      method: 'POST',
      body: JSON.stringify({ referralCode }),
    });
  }

  async applyReferralCode(referralCode: string): Promise<any> {
    return this.request('/referral/apply', {
      method: 'POST',
      body: JSON.stringify({ referralCode }),
    });
  }

  async shareReferralCode(method: string): Promise<any> {
    return this.request('/referral/share', {
      method: 'POST',
      body: JSON.stringify({ method }),
    });
  }

  async getReferralLeaderboard(): Promise<any> {
    return this.request('/referral/leaderboard');
  }

  async getReferralTree(): Promise<any> {
    return this.request('/referral/tree');
  }

  async verifyGooglePlayPurchase(purchaseData: {
    packageName: string;
    productId: string;
    purchaseToken: string;
    subscriptionPlanId: string;
  }): Promise<any> {
    return this.request('/subscription/verify-google-play-purchase', {
      method: 'POST',
      body: JSON.stringify(purchaseData),
    });
  }

  async deleteBotConfig(id: string): Promise<any> {
    return this.request(`/bot-configs/${id}`, {
      method: 'DELETE',
    });
  }

  async getPincodeDetails(pincode: string): Promise<any> {
    try {
      console.log('Making pincode API request for:', pincode);
      const url = `https://api.postalpincode.in/pincode/${pincode}`;
      console.log('API URL:', url);

      const response = await fetch(url, {
        method: 'GET',
      });

      console.log('API Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error response:', errorText);
        throw new Error(
          `API request failed: ${response.status} ${response.statusText} - ${errorText}`,
        );
      }

      const data = await response.json();
      console.log('API Response data:', data);

      // Transform postalpincode.in response to match expected format
      if (
        Array.isArray(data) &&
        data.length > 0 &&
        data[0].Status === 'Success'
      ) {
        const postOffices = data[0].PostOffice;
        if (postOffices && postOffices.length > 0) {
          // Return in the format expected by LocationPicker
          return {
            status: 'success',
            data: postOffices.map((office: any) => ({
              pincode: office.Pincode,
              area: office.Name,
              city: office.District,
              state: office.State,
              country: office.Country,
              latitude: null, // This API doesn't provide coordinates
              longitude: null,
            })),
          };
        }
      }

      return {
        status: 'error',
        message: 'No data found for this pincode',
      };
    } catch (error) {
      console.error('Pincode API error:', error);
      throw error;
    }
  }

  async createVideoReel(videoReelData: {
    prompt: string;
    images: string[];
  }): Promise<any> {
    return this.request('/video-reels', {
      method: 'POST',
      body: JSON.stringify(videoReelData),
    });
  }
  async getVideoReelStatus(id: string): Promise<{ videoReel: VideoReel }> {
    return this.request(`/video-reels/${id}/status`);
  }

  async deleteVideoReel(id: string) {
    return this.request(`/video-reels/${id}`, {
      method: 'DELETE',
    });
  }

  async getVideoReelById(id: string): Promise<{ videoReel: VideoReel }> {
    return this.request(`/video-reels/${id}`);
  }

  async getUserVideoReels(params?: {
    page?: number;
    limit?: number;
  }): Promise<{ 
    videoReels: VideoReel[]; 
    pagination: any; 
    visibility?: { totalCountInDb: number; visibilityLimit: number; isLimited: boolean } 
  }> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
    }
    return this.request('/video-reels', { params });
  }

  async getAllSchedules(params?: {
    status?: string;
    startDate?: string;
    endDate?: string;
    leadId?: string;
    emailLeadId?: string;
    propertyId?: string;
    page?: number;
    limit?: number;
  }): Promise<{ 
    schedules: any[]; 
    pagination: any; 
    visibility?: { totalCountInDb: number; visibilityLimit: number; isLimited: boolean } 
  }> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
    }
    return this.request('/schedules', { params });
  }

  async getScheduleById(id: string): Promise<{ schedule: any }> {
    return this.request(`/schedules/${id}`);
  }

  async createSchedule(scheduleData: {
    leadId?: string;
    emailLeadId?: string;
    propertyId?: string;
    scheduledAt: string;
    status?: string;
    notes?: string;
  }): Promise<{ schedule: any }> {
    return this.request('/schedules', {
      method: 'POST',
      body: JSON.stringify(scheduleData),
    });
  }

  async updateSchedule(
    id: string,
    updates: Partial<{
      leadId?: string;
      emailLeadId?: string;
      propertyId?: string;
      scheduledAt?: string;
      status?: string;
      notes?: string;
    }>,
  ): Promise<{ schedule: any }> {
    return this.request(`/schedules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteSchedule(id: string) {
    return this.request(`/schedules/${id}`, {
      method: 'DELETE',
    });
  }

  async getSchedulesProperties(
    userId: string,
  ): Promise<{ userId: string; schedules: any[] }> {
    return this.request(`/schedules/properties/${userId}`);
  }

  async updateFollowUpStatus(
    id: string,
    status: string,
  ): Promise<{ message: string; schedule: any }> {
    return this.request(`/schedules/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async rescheduleSchedule(
    id: string,
    scheduledAt: string,
  ): Promise<{ message: string; schedule: any; event: string }> {
    return this.request(`/schedules/${id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({ scheduledAt }),
    });
  }

  async getSchedulesByDateRange(
    startDate: string,
    endDate: string,
  ): Promise<{ schedules: any[] }> {
    return this.request('/schedules/date-range', {
      params: { startDate, endDate },
    });
  }

  async getChatHistory(
    telegramUserId: string,
    params?: { page?: number; limit?: number },
  ): Promise<{
    telegramUserId: string;
    lead?: Lead;
    chatHistory: ChatMessage[];
    pagination: any;
  }> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
    }
    return this.request(`/chat/history/${telegramUserId}`, { params });
  }

  // Bot Config endpoints
  async getBotConfigs(): Promise<{ botConfigs: any[] }> {
    return this.request('/bot-configs');
  }

  async getBotConfigById(id: string): Promise<{ botConfig: any }> {
    return this.request(`/bot-configs/${id}`);
  }

  async createBotConfig(
    configData: any,
  ): Promise<{ message: string; botConfig: any; setup?: any }> {
    // For WhatsApp, use omni-channel configure endpoint to generate verify token
    if (configData.botType === 'WHATSAPP') {
      const profile = await this.getProfile();
      const userId = profile.user.userId;
      const response = await this.request('/omni-channel/configure', {
        method: 'POST',
        body: JSON.stringify({
          userId,
          channel: 'WHATSAPP',
          config: {
            whatsappAccessToken: configData.whatsappAccessToken,
            whatsappPhoneNumberId: configData.whatsappPhoneNumberId,
            whatsappBusinessAccountId: configData.whatsappBusinessAccountId,
            whatsappAppSecret: configData.whatsappAppSecret,
            whatsappInstructions: configData.whatsappInstructions,
            isActive: configData.isActive,
          },
        }),
      });

      // Normalize response to match expected format
      return {
        message: response.message,
        botConfig: response.config,
        setup: response.setup, // Include setup info for verify token
      };
    }

    // For other bot types, use regular bot-configs endpoint
    return this.request('/bot-configs', {
      method: 'POST',
      body: JSON.stringify(configData),
    });
  }

  async updateBotConfig(
    id: string,
    updates: any,
  ): Promise<{ message: string; botConfig: any; setup?: any }> {
    // For WhatsApp, use omni-channel configure endpoint to ensure verify token generation
    if (updates.whatsappAccessToken || updates.whatsappPhoneNumberId) {
      const profile = await this.getProfile();
      const userId = profile.user.userId;
      const response = await this.request('/omni-channel/configure', {
        method: 'POST',
        body: JSON.stringify({
          userId,
          channel: 'WHATSAPP',
          config: {
            whatsappAccessToken: updates.whatsappAccessToken,
            whatsappPhoneNumberId: updates.whatsappPhoneNumberId,
            whatsappBusinessAccountId: updates.whatsappBusinessAccountId,
            whatsappAppSecret: updates.whatsappAppSecret,
            whatsappInstructions: updates.whatsappInstructions,
            isActive: updates.isActive,
          },
        }),
      });

      // Normalize response to match expected format
      return {
        message: response.message,
        botConfig: response.config,
        setup: response.setup, // Include setup info for verify token
      };
    }

    // For other bot types, use regular bot-configs endpoint
    return this.request(`/bot-configs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  // Simple Bot Config endpoints (no auth required)
  async saveSimpleBotConfig(botData: {
    botName: string;
    ownerName?: string;
    ownerEmail: string;
    ownerPhone?: string;
    telegramBotToken: string;
    telegramBotUsername?: string;
    botInstructions?: string;
  }): Promise<any> {
    return this.request('/bot-configs/simple-save', {
      method: 'POST',
      body: JSON.stringify(botData),
    });
  }

  async getSimpleBotConfigs(): Promise<{ botConfigs: any[] }> {
    return this.request('/bot-configs/simple-list');
  }

  async debugDatabase(): Promise<any> {
    return this.request('/bot-configs/debug-db');
  }

  // Telegram Dashboard endpoints
  async getTelegramDashboard(): Promise<{
    success: boolean;
    stats: any;
    chats: any[];
  }> {
    const profile = await this.getProfile();
    const userId = profile.user.id;

    const status = await this.request(`/omni-channel/status/${userId}`);
    return {
      success: true,
      stats:
        status.channels.find((c: any) => c.channel === 'TELEGRAM')?.stats || {},
      chats: [], // TODO: Get recent chats if needed
    };
  }

  async getTelegramChatMessages(
    telegramUserId: string,
    _botConfigId?: string,
  ): Promise<{ success: boolean; messages: any[]; leadInfo: any }> {
    const chats = await this.request(`/omni-channel/chats/${telegramUserId}`, {
      params: { channel: 'TELEGRAM' },
    });
    return {
      success: true,
      messages: chats,
      leadInfo: {}, // TODO: Get lead info if needed
    };
  }

  async toggleTelegramAIAutoReply(
    telegramUserId: string,
    aiAutoReply: boolean,
  ): Promise<{ success: boolean; message: string }> {
    const profile = await this.getProfile();
    const userId = profile.user.id;

    return this.request(`/omni-channel/toggle/${userId}/${telegramUserId}`, {
      method: 'POST',
      params: { channel: 'TELEGRAM' },
      body: JSON.stringify({ state: aiAutoReply }),
    });
  }



  async getWhatsAppChatHistory(
    whatsappUserId: string,
    params?: { page?: number; limit?: number },
  ): Promise<{
    whatsappUserId: string;
    lead?: Lead;
    chatHistory: ChatMessage[];
    pagination: any;
  }> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
    }
    return this.request(`/omni-channel/chats/${whatsappUserId}`, {
      params: { ...Object.fromEntries(queryParams), channel: 'WHATSAPP' },
    });
  }

  async toggleWhatsAppAIAutoReply(
    whatsappUserId: string,
    aiAutoReply: boolean,
  ): Promise<{ success: boolean; message: string }> {
    const profile = await this.getProfile();
    const userId = profile.user.id;

    return this.request(`/omni-channel/toggle/${userId}/${whatsappUserId}`, {
      method: 'POST',
      params: { channel: 'WHATSAPP' },
      body: JSON.stringify({ state: aiAutoReply }),
    });
  }



  // Lead endpoints
  async getTelegramLeadById(id: string): Promise<{ telegramLead: any }> {
    const response = await this.request(`/leads/${id}`);
    return { telegramLead: response.lead };
  }

  async getWhatsAppLeadById(id: string): Promise<{ whatsappLead: any }> {
    const response = await this.request(`/whatsapp-leads/${id}`);
    return { whatsappLead: response.lead };
  }

  async getTelegramLeads(
    params?: any,
  ): Promise<{ telegramLeads: any[]; pagination: any; visibility?: { totalCountInDb: number; visibilityLimit: number; isLimited: boolean } }> {
    const profile = await this.getProfile();
    const userId = profile.user.userId || profile.user.id;
    console.log('[API] getTelegramLeads - userId:', userId);

    const response = await this.request(`/omni-channel/leads/${userId}`, {
      params: { ...params, channel: 'TELEGRAM' },
    });
    return {
      telegramLeads: response.leads,
      pagination: response.pagination || {
        total: response.leads.length,
        page: 1,
        limit: response.leads.length,
        pages: 1,
      },
      visibility: response.visibility,
    };
  }

  async getWhatsAppLeads(
    params?: any,
  ): Promise<{ whatsappLeads: any[]; pagination: any; visibility?: { totalCountInDb: number; visibilityLimit: number; isLimited: boolean } }> {
    const profile = await this.getProfile();
    // Use Firebase UID if available, otherwise fall back to database UUID
    const userId = profile.user.userId || profile.user.id;
    console.log('[API] getWhatsAppLeads - userId:', userId);
    console.log('[API] getWhatsAppLeads - profile.user:', profile.user);

    if (!userId) {
      throw new Error('User ID not found in profile');
    }

    const response = await this.request(`/omni-channel/leads/${userId}`, {
      params: { ...params, channel: 'WHATSAPP' },
    });
    return {
      whatsappLeads: response.leads,
      pagination: response.pagination || {
        total: response.leads.length,
        page: 1,
        limit: response.leads.length,
        pages: 1,
      },
      visibility: response.visibility,
    };
  }

  async saveChatMessage(messageData: {
    telegramUserId: string;
    message: string;
    response?: string;
    messageType?: string;
    direction?: string;
    language?: string;
  }) {
    return this.request('/chat', {
      method: 'POST',
      body: JSON.stringify(messageData),
    });
  }

  async activateFreePlan(): Promise<any> {
    return this.request('/payment/activate-free-plan', {
      method: 'POST',
    });
  }

  async searchCities(query: string): Promise<any> {
    try {
      const response = await fetch(
        `https://wft-geo-db.p.rapidapi.com/v1/geo/cities?namePrefix=${encodeURIComponent(
          query,
        )}&limit=10`,
        {
          headers: {
            'X-RapidAPI-Key':
              '9d00048e9fmsh7b74c443f9271a7p1f0806jsn2370c0c3634f',
            'X-RapidAPI-Host': 'wft-geo-db.p.rapidapi.com',
          },
        },
      );

      if (!response.ok) {
        throw new Error(`GeoDB API error: ${response.status}`);
      }

      return response.json();
    } catch (error) {
      console.error('City search error:', error);
      throw error;
    }
  }

  async geocodeAddress(address: string): Promise<{
    latitude: number;
    longitude: number;
    formattedAddress: string;
  } | null> {
    const GOOGLE_MAPS_API_KEY = 'AIzaSyBW-RRwbgRfGu32SXghJJBS3BTtymlFTf4'; // Uncommented for geocoding

    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
        address,
      )}&key=${GOOGLE_MAPS_API_KEY}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Geocoding API error: ${response.status}`);
      }

      const data = await response.json();

      if (data.status === 'OK' && data.results.length > 0) {
        const location = data.results[0].geometry.location;
        return {
          latitude: location.lat,
          longitude: location.lng,
          formattedAddress: data.results[0].formatted_address,
        };
      }

      return null;
    } catch (error) {
      console.error('Geocoding error:', error);
      return null;
    }
  }

  async submitFeedback(feedbackData: {
    rating: number;
    impressed: string;
    suggestions: string;
  }): Promise<any> {
    return this.request('/feedback', {
      method: 'POST',
      body: JSON.stringify(feedbackData),
    });
  }

  // Email-specific methods
  async getEmailLeads(
    params?: any,
  ): Promise<{ emailLeads: any[]; pagination: any; visibility?: { totalCountInDb: number; visibilityLimit: number; isLimited: boolean } }> {
    const profile = await this.getProfile();
    const userId = profile.user.userId || profile.user.id;
    const response = await this.request(`/omni-channel/leads/${userId}`, {
      params: { ...params, channel: 'EMAIL' },
    });

    return {
      emailLeads: response.leads,
      pagination: response.pagination || {
        total: response.leads.length,
        page: params?.page || 1,
        limit: params?.limit || 10,
        pages: Math.ceil(response.leads.length / (params?.limit || 10)),
      },
      visibility: response.visibility,
    };
  }

  async getEmailChatHistory(
    email: string,
    params?: { page?: number; limit?: number },
  ): Promise<{
    email: string;
    lead?: Lead;
    chatHistory: ChatMessage[];
    pagination: any;
  }> {
    const profile = await this.getProfile();
    const userId = profile.user.userId || profile.user.id;

    return this.request(`/omni-channel/chats/${encodeURIComponent(email)}`, {
      params: { ...params, channel: 'EMAIL', userId },
    });
  }



  async toggleEmailAIAutoReply(
    email: string,
    aiAutoReply: boolean,
  ): Promise<{ success: boolean; message: string }> {
    const profile = await this.getProfile();
    const userId = profile.user.id || profile.user.userId;

    return this.request(`/omni-channel/toggle/${userId}/${email}`, {
      method: 'POST',
      params: { channel: 'EMAIL' },
      body: JSON.stringify({ state: aiAutoReply }),
    });
  }

  async sendEmailManualReply(params: {
    leadId: string;
    to: string;
    message: string;
    subject?: string;
  }): Promise<{ success: boolean; message: string }> {
    const profile = await this.getProfile();
    const userId = profile.user.id || profile.user.userId;
    
    return this.request('/omni-channel/send', {
      method: 'POST',
      body: JSON.stringify({ ...params, userId, channel: 'EMAIL' }),
    });
  }

  async sendWhatsAppManualReply(params: {
    leadId: string;
    to: string;
    message: string;
  }): Promise<{ success: boolean; message: string }> {
    const profile = await this.getProfile();
    const userId = profile.user.id || profile.user.userId;
    
    return this.request('/omni-channel/send', {
      method: 'POST',
      body: JSON.stringify({ ...params, userId, channel: 'WHATSAPP' }),
    });
  }

  async sendTelegramManualReply(params: {
    leadId: string;
    to: string;
    message: string;
  }): Promise<{ success: boolean; message: string }> {
    const profile = await this.getProfile();
    const userId = profile.user.id || profile.user.userId;
    
    return this.request('/omni-channel/send', {
      method: 'POST',
      body: JSON.stringify({ ...params, userId, channel: 'TELEGRAM' }),
    });
  }

  async getLatestVersion(): Promise<{ success: boolean; version: string }> {
    // Public endpoint, no auth needed
    const url = `${API_BASE_URL}/version/latest`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw {
        status: response.status,
        message: 'Failed to fetch latest version',
      };
    }

    return response.json();
  }

  // =================== RPS (Partner System) Endpoints ===================

  // Partner Dashboard
  async getPartnerDashboard(): Promise<any> {
    return this.request('/partner/dashboard');
  }

  // Commission endpoints
  async getCommissionStats(): Promise<any> {
    return this.request('/commissions/stats');
  }

  async getCommissionHistory(filters?: {
    isPaid?: boolean;
    commissionType?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<any> {
    return this.request('/commissions/history', { params: filters });
  }

  // Payout endpoints
  async requestPayout(data: {
    amount: number;
    paymentMethod: string;
    paymentDetails: any;
  }): Promise<any> {
    return this.request('/payouts/request', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getPayoutHistory(): Promise<any> {
    return this.request('/payouts/history');
  }

  async cancelPayout(id: string): Promise<any> {
    return this.request(`/payouts/${id}/cancel`, {
      method: 'PUT',
    });
  }
  async getAgentModeStatus(
    leadId: string,
    channel: 'WHATSAPP' | 'TELEGRAM' | 'EMAIL' = 'WHATSAPP',
  ): Promise<{ agentMode: boolean }> {
    const profile = await this.getProfile();
    const userId = profile.user.id;

    return this.request(`/omni-channel/status/${userId}/${leadId}`, {
      params: { channel },
    });
  }
}

export const apiService = new ApiService();
