import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Platform,
  Image,
  Modal,
  KeyboardAvoidingView,
  Animated,
  ActivityIndicator,
} from 'react-native';
import {
  useNavigation,
  useFocusEffect,
  NavigationProp,
} from '@react-navigation/native';
import { apiService, Lead, ChatMessage } from '../utils/api';
import { RootStackParamList } from '../types/navigation';
import { useTheme } from '../context/ThemeContext';
import { useSubscription } from '../context/SubscriptionContext';
import { Alert } from 'react-native';

// Utility function to format time duration
const formatTimeAgo = (dateString: string | null): string => {
  if (!dateString) return 'Never';

  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString();
};

// Status color mapping using your theme
const getStatusColor = (status: string, isDarkMode: boolean) => {
  switch (status) {
    case 'HIGH':
      return isDarkMode ? '#10b981' : '#10b981'; // Available green
    case 'MEDIUM':
      return isDarkMode ? '#f59e0b' : '#f59e0b'; // Reserved amber
    case 'NOT_QUALIFIED':
      return isDarkMode ? '#ef4444' : '#ef4444'; // Sold red
    default:
      return isDarkMode ? '#B0B8D0' : '#5C668C';
  }
};

const getFollowUpStatusColor = (status: string | undefined, isDarkMode: boolean) => {
  switch (status) {
    case 'COMPLETED':
      return isDarkMode ? '#10b981' : '#10b981';
    case 'PENDING':
      return isDarkMode ? '#f59e0b' : '#f59e0b';
    case 'CANCELLED':
      return isDarkMode ? '#ef4444' : '#ef4444';
    default:
      return isDarkMode ? '#B0B8D0' : '#5C668C';
  }
};

const LeadCard = ({
  lead,
  navigation,
  onChatPress,
  isDarkMode = true,
}: {
  lead: Lead;
  navigation: any;
  onChatPress: (lead: Lead) => void;
  isDarkMode?: boolean;
}) => {
  const isTelegram = !!lead.telegramUserId;
  const isWhatsApp = !!lead.whatsappUserId;
  const isEmail = !!lead.email;

  const handlePress = () => {
    if (isTelegram) {
      navigation.navigate('TelegramLeads');
    } else if (isWhatsApp) {
      navigation.navigate('WhatsAppLeads');
    } else if (isEmail) {
      navigation.navigate('EmailLeads');
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.leadCard,
        isDarkMode ? styles.darkLeadCard : styles.lightLeadCard,
      ]}
      onPress={handlePress}
    >
      <View style={styles.leadHeader}>
        <View style={styles.leadInfo}>
          <Text
            style={[
              styles.leadName,
              isDarkMode ? styles.darkLeadName : styles.lightLeadName,
            ]}
          >
            {lead.name || 'Unknown Lead'}
          </Text>
          <Text
            style={[
              styles.telegramId,
              isDarkMode ? styles.darkTelegramId : styles.lightTelegramId,
            ]}
          >
            {isEmail ? lead.email : `@${lead.telegramUserId || lead.whatsappUserId}`}
          </Text>
        </View>
        <View style={styles.statusContainer}>
          <Text
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(lead.status, isDarkMode) },
            ]}
          >
            {lead.status.replace('_', ' ')}
          </Text>
          {lead.followUpStatus && (
            <Text
              style={[
                styles.followUpBadge,
                {
                  backgroundColor: getFollowUpStatusColor(lead.followUpStatus, isDarkMode),
                },
              ]}
            >
              {lead.followUpStatus}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.leadDetails}>
        <View style={styles.leadDetailsRow}>
          {lead.phoneNumber && (
            <Text
              style={[
                styles.detailText,
                isDarkMode ? styles.darkDetailText : styles.lightDetailText,
              ]}
            >
              📞 {lead.phoneNumber}
            </Text>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {isTelegram ? (
              <>
                <Image
                  source={require('../assets/telegram.jpg')}
                  style={{ width: 16, height: 16, marginRight: 4 }}
                />
                <Text
                  style={[
                    styles.mediumText,
                    isDarkMode ? styles.darkMediumText : styles.lightMediumText,
                  ]}
                >
                  Telegram
                </Text>
              </>
            ) : isWhatsApp ? (
              <>
                <Image
                  source={require('../assets/whatsapp.jpg')}
                  style={{ width: 16, height: 16, marginRight: 4 }}
                />
                <Text
                  style={[
                    styles.mediumText,
                    isDarkMode ? styles.darkMediumText : styles.lightMediumText,
                  ]}
                >
                  WhatsApp
                </Text>
              </>
            ) : isEmail ? (
              <>
                <Text style={{ fontSize: 16, marginRight: 4 }}>📧</Text>
                <Text
                  style={[
                    styles.mediumText,
                    isDarkMode ? styles.darkMediumText : styles.lightMediumText,
                  ]}
                >
                  Email
                </Text>
              </>
            ) : (
              <Text
                style={[
                  styles.mediumText,
                  isDarkMode ? styles.darkMediumText : styles.lightMediumText,
                ]}
              >
                📱 Unknown
              </Text>
            )}
          </View>
        </View>
        {lead.budget && (
          <Text
            style={[
              styles.detailText,
              isDarkMode ? styles.darkDetailText : styles.lightDetailText,
            ]}
          >
            💰 ₹{lead.budget.toLocaleString()}
          </Text>
        )}
        {lead.expectations && (
          <Text
            style={[
              styles.expectationsText,
              isDarkMode
                ? styles.darkExpectationsText
                : styles.lightExpectationsText,
            ]}
            numberOfLines={2}
          >
            {lead.expectations}
          </Text>
        )}
      </View>

      <View
        style={[
          styles.leadFooter,
          isDarkMode ? styles.darkLeadFooter : styles.lightLeadFooter,
        ]}
      >
        <Text
          style={[
            styles.dateText,
            isDarkMode ? styles.darkDateText : styles.lightDateText,
          ]}
        >
          {new Date(lead.createdAt).toLocaleDateString()}
        </Text>
        <Text
          style={[
            styles.interactionText,
            isDarkMode
              ? styles.darkInteractionText
              : styles.lightInteractionText,
          ]}
        >
          Last: {formatTimeAgo(lead.lastInteraction || null)}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const StatusFilter = ({
  statusFilter,
  setStatusFilter,
  isDarkMode = true,
}: {
  statusFilter: string;
  setStatusFilter: (status: string) => void;
  isDarkMode?: boolean;
}) => {
  const statuses = ['ALL', 'HIGH', 'MEDIUM', 'NOT_QUALIFIED'];

  return (
    <View
      style={[
        styles.filterContainer,
        isDarkMode ? styles.darkFilterContainer : styles.lightFilterContainer,
      ]}
    >
      <Text
        style={[
          styles.filterTitle,
          isDarkMode ? styles.darkFilterTitle : styles.lightFilterTitle,
        ]}
      >
        Filter by Status:
      </Text>
      <View style={styles.filterButtons}>
        {statuses.map(status => (
          <TouchableOpacity
            key={status}
            style={[
              styles.filterButton,
              statusFilter === (status === 'ALL' ? '' : status) &&
                styles.filterButtonActive,
              isDarkMode ? styles.darkFilterButton : styles.lightFilterButton,
            ]}
            onPress={() => setStatusFilter(status === 'ALL' ? '' : status)}
          >
            <Text
              style={[
                styles.filterButtonText,
                statusFilter === (status === 'ALL' ? '' : status) &&
                  styles.filterButtonTextActive,
                isDarkMode
                  ? styles.darkFilterButtonText
                  : styles.lightFilterButtonText,
              ]}
            >
              {status.replace('_', ' ')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const StatCard = ({
  title,
  value,
  subtitle,
  color = '#6C5CE7',
  isDarkMode = true,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  color?: string;
  isDarkMode?: boolean;
}) => (
  <View
    style={[
      styles.statCard,
      isDarkMode ? styles.darkStatCard : styles.lightStatCard,
    ]}
  >
    <View style={[styles.statAccent, { backgroundColor: color }]} />
    <Text
      style={[
        styles.statValue,
        isDarkMode ? styles.darkStatValue : styles.lightStatValue,
      ]}
    >
      {value}
    </Text>
    <Text
      style={[
        styles.statTitle,
        isDarkMode ? styles.darkStatTitle : styles.lightStatTitle,
      ]}
    >
      {title}
    </Text>
    {subtitle && (
      <Text
        style={[
          styles.statSubtitle,
          isDarkMode ? styles.darkStatSubtitle : styles.lightStatSubtitle,
        ]}
      >
        {subtitle}
      </Text>
    )}
  </View>
);

const LeadsScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { isDarkMode } = useTheme();
  const { subscription, refreshSubscription } = useSubscription();

  // --- Plan Logic ---
  const isExpired = subscription?.status === 'EXPIRED';
  const isFree = !subscription || subscription?.subscriptionPlan?.name === 'Free';
  const isAdmin = subscription?.user?.role === 'ADMIN';

  // Navigation Guard Helper
  const handleRestrictedNavigation = (channel: string, screen: keyof RootStackParamList) => {
    if (isAdmin) {
      navigation.navigate(screen as any);
      return;
    }

    if (isExpired) {
      Alert.alert(
        'Subscription Expired',
        `Your subscription has expired. Renew to access your ${channel} leads.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Renew', onPress: () => navigation.navigate('SubscriptionPlans') }
        ]
      );
      return;
    }

    if (isFree) {
      Alert.alert(
        'Upgrade Required',
        `${channel} Leads are available on Basic and Pro plans.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => navigation.navigate('SubscriptionPlans') }
        ]
      );
      return;
    }

    navigation.navigate(screen as any);
  };
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [statusFilter, setStatusFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState(''); // '' for all, 'telegram', 'whatsapp'
  const [stats, setStats] = useState({
    totalLeads: 0,
    qualifiedLeads: 0,
    pendingFollowUps: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  });
  const [visibility, setVisibility] = useState<{ totalCountInDb: number; visibilityLimit: number; isLimited: boolean } | null>(null);

  // Chat State
  const [showChatModal, setShowChatModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [fetchingMessages, setFetchingMessages] = useState(false);
  const [replyMessage, setReplyMessage] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [messageInputHeight, setMessageInputHeight] = useState(40);
  const [botConfigId, setBotConfigId] = useState<string | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const fetchBotConfigId = async (channel: string) => {
    try {
      const botConfigs = await apiService.getBotConfigs();
      const bot = botConfigs.botConfigs.find(
        (config: any) => config.botType === channel.toUpperCase(),
      );
      if (bot) {
        setBotConfigId(bot.id);
        return bot.id;
      }
    } catch (error) {
      console.error('Error fetching bot config:', error);
    }
    return null;
  };

  const fetchChatMessages = async (lead: Lead) => {
    setFetchingMessages(true);
    try {
      let response;
      if (lead.email) {
        response = await apiService.getEmailChatHistory(lead.email);
      } else if (lead.telegramUserId) {
        response = await apiService.getChatHistory(lead.telegramUserId);
      } else if (lead.whatsappUserId) {
        response = await apiService.getWhatsAppChatHistory(lead.whatsappUserId);
      }
      setChatMessages(response?.chatHistory || []);
    } catch (error) {
      console.error('Error fetching chat messages:', error);
      setChatMessages([]);
    } finally {
      setFetchingMessages(false);
    }
  };

  const handleChatPress = useCallback(
    async (lead: Lead) => {
      setSelectedLead(lead);
      setShowChatModal(true);
      setChatMessages([]);
      setReplyMessage('');
      setReplyMessage('');

      const channel = lead.email ? 'EMAIL' : lead.telegramUserId ? 'TELEGRAM' : 'WHATSAPP';
      await fetchBotConfigId(channel);
      await fetchChatMessages(lead);

      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    },
    [fadeAnim],
  );

  const closeChatModal = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setShowChatModal(false);
      setSelectedLead(null);
      setChatMessages([]);
      setReplyMessage('');
    });
  };

  const sendReply = async () => {
    if (!selectedLead || !replyMessage.trim()) return;
    setChatLoading(true);

    try {
      if (selectedLead.email) {
        await apiService.sendEmailManualReply({
          leadId: selectedLead.email,
          to: selectedLead.email,
          message: replyMessage,
        });
      } else if (selectedLead.telegramUserId) {
        await apiService.sendTelegramManualReply({
          leadId: selectedLead.telegramUserId,
          to: selectedLead.telegramUserId,
          message: replyMessage,
        });
      } else if (selectedLead.whatsappUserId) {
        await apiService.sendWhatsAppManualReply({
          leadId: selectedLead.whatsappUserId,
          to: selectedLead.whatsappUserId,
          message: replyMessage,
        });
      }

      setReplyMessage('');
      await fetchChatMessages(selectedLead);
    } catch (error) {
      console.error('Error sending reply:', error);
    } finally {
      setChatLoading(false);
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isOutgoing = item.messageType === 'outgoing' || item.direction === 'OUTBOUND';
    return (
      <View
        style={[
          styles.messageContainer,
          isOutgoing ? styles.outgoingMessageContainer : styles.incomingMessageContainer,
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            isOutgoing
              ? isDarkMode ? styles.outgoingBubbleDark : styles.outgoingBubbleLight
              : isDarkMode ? styles.incomingBubbleDark : styles.incomingBubbleLight,
          ]}
        >
          {item.subject && (
            <Text style={[styles.messageSubject, isDarkMode ? styles.darkText : styles.lightText]}>
              Sub: {item.subject}
            </Text>
          )}
          <Text style={[styles.messageText, isDarkMode ? styles.darkText : styles.lightText]}>
            {item.message || item.response}
          </Text>
          <Text style={styles.messageTime}>
            {new Date(item.sentAt || item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    );
  };

  const loadLeads = useCallback(
    async (page = 1, append = false) => {
      try {
        const params: any = {
          page,
          limit: pagination.limit,
          status: statusFilter || undefined,
          channel: channelFilter || undefined,
        };

        const response = await apiService.getLeads(params);
        console.log('DEBUG: LeadsScreen response:', JSON.stringify({
             visibility: response.visibility, 
             pagination: response.pagination 
        }, null, 2));

        const leadsWithMockData = response.leads.map(lead => ({
          ...lead,
          lastInteraction: lead.lastInteraction || lead.updatedAt,
        }));

        if (append) {
          setLeads(prev => {
            const newLeads = [...prev, ...leadsWithMockData];
            const qualifiedCount = newLeads.filter(
              lead => lead.status === 'MEDIUM' || lead.status === 'HIGH',
            ).length;
            const pendingFollowUps = newLeads.filter(
              lead => lead.followUpStatus === 'PENDING',
            ).length;

            setStats({
              totalLeads: response.visibility?.totalCountInDb || response.pagination.total || 0,
              qualifiedLeads: qualifiedCount,
              pendingFollowUps,
            });
            return newLeads;
          });
        } else {
          setLeads(leadsWithMockData);
          const qualifiedCount = leadsWithMockData.filter(
            lead => lead.status === 'MEDIUM' || lead.status === 'HIGH',
          ).length;
          const pendingFollowUps = leadsWithMockData.filter(
            lead => lead.followUpStatus === 'PENDING',
          ).length;

          setStats({
            totalLeads: response.visibility?.totalCountInDb || response.pagination.total || 0,
            qualifiedLeads: qualifiedCount,
            pendingFollowUps,
          });
        }

        setPagination(response.pagination);
        setVisibility(response.visibility || null);
      } catch (error) {
        console.error('Error loading leads:', error);
        // Display user-friendly message instead of alert
        // Continue with empty leads array - will show "No leads found"
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [pagination.limit, statusFilter, channelFilter],
  );

  useFocusEffect(
    useCallback(() => {
      refreshSubscription();
      loadLeads(1, false);
    }, [loadLeads, refreshSubscription]),
  );

  // Reload leads when channel filter changes
  useEffect(() => {
    loadLeads(1, false);
  }, [channelFilter, loadLeads]);

  const onRefresh = () => {
    setRefreshing(true);
    loadLeads(1, false);
  };

  const loadMore = () => {
    if (pagination.page < pagination.pages && !loading) {
      loadLeads(pagination.page + 1, true);
    }
  };



  return (
    <View
      style={[
        styles.container,
        isDarkMode ? styles.darkContainer : styles.lightContainer,
      ]}
    >
      {/* Stats Header */}
      <View
        style={[
          styles.statsHeader,
          isDarkMode ? styles.darkHeader : styles.lightHeader,
        ]}
      >
        <Text
          style={[
            styles.statsHeaderTitle,
            isDarkMode ? styles.darkText : styles.lightText,
          ]}
        >
          Leads stats and chats
        </Text>
        <View style={styles.statsGrid}>
          <StatCard
            title="Total Leads"
            value={visibility?.isLimited ? visibility.visibilityLimit : (visibility?.totalCountInDb ?? stats.totalLeads)}
            subtitle={visibility?.isLimited ? `of ${visibility.totalCountInDb} total` : "Across all channels"}
            color="#6C5CE7"
            isDarkMode={isDarkMode}
          />
          <StatCard
            title="Qualified Leads"
            value={stats.qualifiedLeads}
            subtitle="High/Medium"
            color="#4CE8E8" // Cyan accent
            isDarkMode={isDarkMode}
          />
          <StatCard
            title="Pending Follow-ups"
            value={stats.pendingFollowUps}
            subtitle="Requires action"
            color="#FF6EC7" // Magenta accent
            isDarkMode={isDarkMode}
          />
        </View>
      </View>

      {/* Channel Filter */}
      <View
        style={[
          styles.channelNavigation,
          isDarkMode
            ? styles.darkChannelNavigation
            : styles.lightChannelNavigation,
        ]}
      >
        <View style={styles.channelRow}>
          <TouchableOpacity
            style={[
              styles.channelButton,
              channelFilter === 'telegram' && styles.channelButtonActive,
              isDarkMode ? styles.darkChannelButton : styles.lightChannelButton,
            ]}
            onPress={() => {
              setChannelFilter('telegram');
              // Navigate to dedicated Telegram leads screen
              navigation.navigate('TelegramLeads');
            }}
          >
            <View style={styles.channelButtonContent}>
              <Image
                source={require('../assets/telegram.jpg')}
                style={{ width: 16, height: 16, marginRight: 8 }}
              />
              <Text
                style={[
                  styles.channelButtonText,
                  channelFilter === 'telegram' && styles.channelButtonTextActive,
                  isDarkMode
                    ? styles.darkChannelButtonText
                    : styles.lightChannelButtonText,
                ]}
              >
                Telegram
              </Text>
            </View>
          </TouchableOpacity>
        </View>
        <View style={styles.channelRow}>
          <TouchableOpacity
            style={[
              styles.channelButton,
              channelFilter === 'whatsapp' && styles.channelButtonActive,
              isDarkMode ? styles.darkChannelButton : styles.lightChannelButton,
              ((isFree || isExpired) && !isAdmin) && (isDarkMode ? styles.darkLockedChannelButton : styles.lightLockedChannelButton),
            ]}
            onPress={() => {
              setChannelFilter('whatsapp');
              handleRestrictedNavigation('WhatsApp', 'WhatsAppLeads');
            }}
          >
            <View style={styles.channelButtonContent}>
              <Image
                source={require('../assets/whatsapp.jpg')}
                style={[{ width: 16, height: 16, marginRight: 8 }, ((isFree || isExpired) && !isAdmin) && { opacity: 0.5, tintColor: 'gray' }]}
              />
              <Text
                style={[
                  styles.channelButtonText,
                  channelFilter === 'whatsapp' && styles.channelButtonTextActive,
                  isDarkMode
                    ? styles.darkChannelButtonText
                    : styles.lightChannelButtonText,
                  ((isFree || isExpired) && !isAdmin) && styles.lockedChannelButtonText,
                ]}
              >
                {(isFree || isExpired) && !isAdmin ? '🔒 ' : ''}WhatsApp
              </Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.channelButton,
              channelFilter === 'email' && styles.channelButtonActive,
              isDarkMode ? styles.darkChannelButton : styles.lightChannelButton,
              ((isFree || isExpired) && !isAdmin) && (isDarkMode ? styles.darkLockedChannelButton : styles.lightLockedChannelButton),
            ]}
            onPress={() => {
              setChannelFilter('email');
              handleRestrictedNavigation('Email', 'EmailLeads');
            }}
          >
            <View style={styles.channelButtonContent}>
              <Text
                style={[
                  styles.channelButtonText,
                  channelFilter === 'email' && styles.channelButtonTextActive,
                  isDarkMode
                    ? styles.darkChannelButtonText
                    : styles.lightChannelButtonText,
                  ((isFree || isExpired) && !isAdmin) && styles.lockedChannelButtonText,
                ]}
              >
                {(isFree || isExpired) && !isAdmin ? '🔒 📧 Email' : '📧 Email'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>



      {/* Status Filter */}
      <StatusFilter
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        isDarkMode={isDarkMode}
      />

      {/* Leads List */}
      <FlatList
        data={leads}
        renderItem={({ item }) => (
          <LeadCard
            lead={item}
            navigation={navigation}
            onChatPress={handleChatPress}
            isDarkMode={isDarkMode}
          />
        )}
        keyExtractor={item => item.id}
        onEndReached={loadMore}
        onEndReachedThreshold={0.1}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={isDarkMode ? '#6C5CE7' : '#6C5CE7'}
            colors={[isDarkMode ? '#6C5CE7' : '#6C5CE7']}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text
              style={[
                styles.emptyText,
                isDarkMode ? styles.darkEmptyText : styles.lightEmptyText,
              ]}
            >
              {loading
                ? 'Loading leads...'
                : channelFilter === 'telegram'
                ? 'No Telegram leads found'
                : channelFilter === 'whatsapp'
                ? 'No WhatsApp leads found'
                : 'No leads found'}
            </Text>
          </View>
        }
        ListFooterComponent={
          pagination.page < pagination.pages ? (
            <View style={styles.loadingMore}>
              <Text
                style={[
                  styles.loadingMoreText,
                  isDarkMode
                    ? styles.darkLoadingMoreText
                    : styles.lightLoadingMoreText,
                ]}
              >
                Loading more...
              </Text>
            </View>
          ) : null
        }
        contentContainerStyle={styles.listContentContainer}
      />

      {/* Results count */}
      <View
        style={[
          styles.footer,
          isDarkMode ? styles.darkFooter : styles.lightFooter,
        ]}
      >
        <Text
          style={[
            styles.resultsText,
            isDarkMode ? styles.darkResultsText : styles.lightResultsText,
          ]}
        >
          {pagination.total} leads found
        </Text>
      </View>

      {/* Unified Chat Modal */}
      <Modal
        visible={showChatModal}
        animationType="none"
        transparent={true}
        onRequestClose={closeChatModal}
      >
        <View style={styles.modalOverlay}>
          <Animated.View style={[styles.modalContainer, { opacity: fadeAnim }]}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={styles.keyboardAvoidingView}
            >
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, isDarkMode ? styles.darkText : styles.lightText]}>
                  Chat with {selectedLead?.name || 'Lead'}
                </Text>
                <TouchableOpacity onPress={closeChatModal}>
                  <Text style={styles.closeButtonText}>✕</Text>
                </TouchableOpacity>
              </View>

              <FlatList
                data={chatMessages}
                renderItem={renderMessage}
                keyExtractor={(item, index) => `${item.id || index}`}
                style={styles.messagesList}
                ListHeaderComponent={fetchingMessages ? <ActivityIndicator size="small" color="#6C5CE7" style={{ margin: 20 }} /> : null}
                ListEmptyComponent={!fetchingMessages ? <Text style={styles.noMessagesText}>No messages yet</Text> : null}
                ref={ref => { if (ref) ref.scrollToEnd({ animated: true }); }}
              />

              <View style={[styles.inputContainer, isDarkMode ? styles.darkInputContainer : styles.lightInputContainer]}>

                <View style={styles.inputRow}>
                  <TextInput
                    style={[styles.modalInput, isDarkMode ? styles.darkModalInput : styles.lightModalInput]}
                    placeholder="Type a message..."
                    placeholderTextColor="#888"
                    value={replyMessage}
                    onChangeText={setReplyMessage}
                    multiline
                  />
                  <TouchableOpacity
                    style={[styles.modalSendButton, (!replyMessage.trim() || chatLoading) && styles.disabledSendButton]}
                    onPress={sendReply}
                    disabled={!replyMessage.trim() || chatLoading}
                  >
                    {chatLoading ? <ActivityIndicator size="small" color="#FFF" /> : <Text style={styles.sendButtonText}>Send</Text>}
                  </TouchableOpacity>
                </View>
              </View>
            </KeyboardAvoidingView>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
  },
  darkContainer: {
    backgroundColor: '#2C2F5A',
  },
  lightContainer: {
    backgroundColor: '#F8FAFF',
  },
  statsHeader: {
    padding: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 24,
  },
  darkHeader: {
    backgroundColor: '#2C2F5A',
  },
  lightHeader: {
    backgroundColor: '#F8FAFF',
  },
  statsHeaderTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 16,
    fontFamily: 'System',
  },
  darkText: {
    color: '#FFFFFF',
  },
  lightText: {
    color: '#1A1F71',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    width: '31.3%',
    position: 'relative',
  },
  darkStatCard: {
    backgroundColor: '#24274A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  lightStatCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#EDF0F7',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  statAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 5,
    fontFamily: 'System',
  },
  darkStatValue: {
    color: '#FFFFFF',
  },
  lightStatValue: {
    color: '#1A1F71',
  },
  statTitle: {
    fontSize: 11,
    textTransform: 'uppercase',
    fontWeight: '700',
    letterSpacing: 0.5,
    fontFamily: 'System',
  },
  darkStatTitle: {
    color: '#B0B8D0',
  },
  lightStatTitle: {
    color: '#5C668C',
  },
  statSubtitle: {
    fontSize: 10,
    marginTop: 3,
    fontFamily: 'System',
  },
  darkStatSubtitle: {
    color: '#B0B8D0',
  },
  lightStatSubtitle: {
    color: '#5C668C',
  },
  searchContainer: {
    padding: 15,
    borderBottomWidth: 1,
  },
  darkSearchContainer: {
    backgroundColor: '#2C2F5A',
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  lightSearchContainer: {
    backgroundColor: '#F8FAFF',
    borderBottomColor: '#EDF0F7',
  },
  searchInput: {
    height: 48,
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 16,
    fontFamily: 'System',
  },
  darkSearchInput: {
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255,255,255,0.1)',
    color: '#FFFFFF',
  },
  lightSearchInput: {
    borderColor: '#EDF0F7',
    backgroundColor: '#FFFFFF',
    color: '#1A1F71',
  },
  filterContainer: {
    padding: 16,
    borderBottomWidth: 1,
  },
  darkFilterContainer: {
    backgroundColor: '#2C2F5A',
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  lightFilterContainer: {
    backgroundColor: '#F8FAFF',
    borderBottomColor: '#EDF0F7',
  },
  filterTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
    fontFamily: 'System',
  },
  darkFilterTitle: {
    color: '#FFFFFF',
  },
  lightFilterTitle: {
    color: '#1A1F71',
  },
  filterButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  filterButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    marginRight: 10,
    marginBottom: 10,
  },
  darkFilterButton: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  lightFilterButton: {
    backgroundColor: '#F3F4F6',
  },
  filterButtonActive: {
    backgroundColor: '#6C5CE7',
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'System',
  },
  darkFilterButtonText: {
    color: '#B0B8D0',
  },
  lightFilterButtonText: {
    color: '#5C668C',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  leadCard: {
    margin: 12,
    marginBottom: 8,
    borderRadius: 16,
    padding: 16,
  },
  darkLeadCard: {
    backgroundColor: '#24274A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  lightLeadCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#EDF0F7',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  leadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  leadInfo: {
    flex: 1,
  },
  leadName: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 4,
    fontFamily: 'System',
  },
  darkLeadName: {
    color: '#FFFFFF',
  },
  lightLeadName: {
    color: '#1A1F71',
  },
  telegramId: {
    fontSize: 14,
    fontFamily: 'System',
  },
  darkTelegramId: {
    color: '#B0B8D0',
  },
  lightTelegramId: {
    color: '#5C668C',
  },
  statusContainer: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '700',
    textTransform: 'capitalize',
    marginBottom: 6,
    fontFamily: 'System',
  },
  followUpBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
    textTransform: 'capitalize',
    fontFamily: 'System',
  },
  leadDetails: {
    marginBottom: 12,
  },
  leadDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  detailText: {
    fontSize: 14,
    fontFamily: 'System',
  },
  darkDetailText: {
    color: '#B0B8D0',
  },
  lightDetailText: {
    color: '#5C668C',
  },
  mediumText: {
    fontSize: 13,
    fontWeight: '600',
    fontFamily: 'System',
  },
  darkMediumText: {
    color: '#4CE8E8',
  },
  lightMediumText: {
    color: '#4CE8E8',
  },
  expectationsText: {
    fontSize: 14,
    marginTop: 6,
    lineHeight: 20,
    fontFamily: 'System',
  },
  darkExpectationsText: {
    color: '#FFFFFF',
  },
  lightExpectationsText: {
    color: '#1A1F71',
  },
  leadFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
  },
  darkLeadFooter: {
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  lightLeadFooter: {
    borderTopColor: '#EDF0F7',
  },
  dateText: {
    fontSize: 12,
    fontFamily: 'System',
  },
  darkDateText: {
    color: '#B0B8D0',
  },
  lightDateText: {
    color: '#5C668C',
  },
  interactionText: {
    fontSize: 12,
    fontFamily: 'System',
  },
  darkInteractionText: {
    color: '#B0B8D0',
  },
  lightInteractionText: {
    color: '#5C668C',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 50,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    fontFamily: 'System',
  },
  darkEmptyText: {
    color: '#B0B8D0',
  },
  lightEmptyText: {
    color: '#5C668C',
  },
  loadingMore: {
    padding: 20,
    alignItems: 'center',
  },
  loadingMoreText: {
    fontFamily: 'System',
  },
  darkLoadingMoreText: {
    color: '#B0B8D0',
  },
  lightLoadingMoreText: {
    color: '#5C668C',
  },
  footer: {
    padding: 12,
    alignItems: 'center',
    borderTopWidth: 1,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  darkFooter: {
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  lightFooter: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderTopColor: '#EDF0F7',
  },
  resultsText: {
    fontSize: 13,
    fontFamily: 'System',
  },
  darkResultsText: {
    color: '#B0B8D0',
  },
  lightResultsText: {
    color: '#5C668C',
  },
  channelNavigation: {
    marginTop: 20,
    paddingHorizontal: 24,
  },
  channelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  darkChannelNavigation: {
    backgroundColor: '#2C2F5A',
  },
  lightChannelNavigation: {
    backgroundColor: '#F8FAFF',
  },
  channelButton: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 16,
    flex: 1,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  channelButtonActive: {
    backgroundColor: '#6C5CE7',
  },
  darkChannelButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  lightChannelButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  channelButtonText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    fontFamily: 'System',
    marginLeft: 8,
  },
  channelButtonTextActive: {
    color: '#FFFFFF',
  },
  darkChannelButtonText: {
    color: '#FFFFFF',
  },
  lightChannelButtonText: {
    color: '#1A1F71',
  },
  darkLockedChannelButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
  },
  lightLockedChannelButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.03)',
    borderColor: 'rgba(0, 0, 0, 0.05)',
    borderWidth: 1,
  },
  lockedChannelButtonText: {
    color: '#888',
    opacity: 0.6,
  },
  channelButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContentContainer: {
    paddingBottom: 80,
  },
  chatButton: {
    backgroundColor: '#6C5CE7',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  chatButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '85%',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  closeButtonText: {
    fontSize: 24,
    color: '#888',
  },
  messagesList: {
    flex: 1,
    padding: 15,
  },
  messageContainer: {
    marginVertical: 5,
    maxWidth: '80%',
  },
  incomingMessageContainer: {
    alignSelf: 'flex-start',
  },
  outgoingMessageContainer: {
    alignSelf: 'flex-end',
  },
  messageBubble: {
    padding: 12,
    borderRadius: 18,
  },
  incomingBubbleLight: {
    backgroundColor: '#F0F0F0',
  },
  incomingBubbleDark: {
    backgroundColor: '#3A3F6D',
  },
  outgoingBubbleLight: {
    backgroundColor: '#6C5CE7',
  },
  outgoingBubbleDark: {
    backgroundColor: '#4E41B5',
  },
  messageText: {
    fontSize: 15,
  },
  messageSubject: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  messageTime: {
    fontSize: 10,
    marginTop: 4,
    color: '#888',
    textAlign: 'right',
  },
  inputContainer: {
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#EEE',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalInput: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    maxHeight: 100,
    marginRight: 10,
  },
  modalSendButton: {
    backgroundColor: '#6C5CE7',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  disabledSendButton: {
    opacity: 0.5,
  },
  sendButtonText: {
    color: '#FFF',
    fontWeight: '700',
  },
  noMessagesText: {
    textAlign: 'center',
    marginTop: 50,
    color: '#888',
  },
  subjectInputStyle: {
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    padding: 8,
    marginBottom: 10,
    fontSize: 13,
  },
  darkInputContainer: {
    backgroundColor: '#2C2F5A',
    borderTopColor: '#3A3F6D',
  },
  lightInputContainer: {
    backgroundColor: '#FFF',
    borderTopColor: '#EEE',
  },
  darkModalInput: {
    backgroundColor: '#1E2145',
    color: '#FFF',
  },
  lightModalInput: {
    backgroundColor: '#F5F5F5',
    color: '#000',
  },

  visibilityBanner: {
    padding: 12,
    backgroundColor: '#6C5CE7',
    marginHorizontal: 16,
    marginBottom: 16,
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
});

export default LeadsScreen;
