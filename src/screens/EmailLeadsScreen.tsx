
import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Alert,
  Modal,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  Animated,
  Switch,
} from 'react-native';
import {
  useNavigation,
  useFocusEffect,
  NavigationProp,
} from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { apiService, Lead, ChatMessage } from '../utils/api';
import { RootStackParamList } from '../types/navigation';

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

const LeadCard = ({
  lead,
  onChatPress,
  isDarkMode,
}: {
  lead: Lead;
  onChatPress: (lead: Lead) => void;
  isDarkMode: boolean;
}) => {
  return (
    <View
      style={[
        styles.leadCard,
        isDarkMode ? styles.darkLeadCard : styles.lightLeadCard,
      ]}
    >
      <TouchableOpacity
        style={styles.leadCardContent}
        onPress={() => onChatPress(lead)}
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
                styles.emailId,
                isDarkMode ? styles.darkEmailId : styles.lightEmailId,
              ]}
            >
              {lead.email}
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
                    backgroundColor: getFollowUpStatusColor(
                      lead.followUpStatus,
                      isDarkMode,
                    ),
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
            <Text
              style={[
                styles.mediumText,
                isDarkMode ? styles.darkMediumText : styles.lightMediumText,
              ]}
            >
              📧 Email
            </Text>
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

      {/* Chat Button */}
      <TouchableOpacity
        style={[
          styles.chatButton,
          isDarkMode ? styles.darkChatButton : styles.lightChatButton,
        ]}
        onPress={() => onChatPress(lead)}
      >
        <Text
          style={[
            styles.chatButtonText,
            isDarkMode ? styles.darkChatButtonText : styles.lightChatButtonText,
          ]}
        >
          💬 Chat
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const StatusFilter = ({
  statusFilter,
  setStatusFilter,
  isDarkMode,
}: {
  statusFilter: string;
  setStatusFilter: (status: string) => void;
  isDarkMode: boolean;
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

const EmailLeadsScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { isDarkMode } = useTheme();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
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
  const [showChatModal, setShowChatModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [aiAutoReplyEnabled, setAiAutoReplyEnabled] = useState(false);
  const [toggleLoading, setToggleLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [fetchingMessages, setFetchingMessages] = useState(false);
  const [botConfigId, setBotConfigId] = useState<string | null>(null);
  const [globalAiEnabled, setGlobalAiEnabled] = useState(false);
  const [isBotConfigLoading, setIsBotConfigLoading] = useState(false);
  const [userSubscription, setUserSubscription] = useState<any>(null);
  const [messageInputHeight, setMessageInputHeight] = useState(40);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const loadLeads = useCallback(
    async (page = 1, append = false) => {
      try {
        const params: any = {
          page,
          limit: pagination.limit,
          search: searchQuery || undefined,
          status: statusFilter || undefined,
        };

        const response = await apiService.getEmailLeads(params);
        setVisibility(response.visibility || null);

        const leadsWithMockData = response.emailLeads.map(lead => ({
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
              totalLeads: response.pagination.total,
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
            totalLeads: response.pagination.total,
            qualifiedLeads: qualifiedCount,
            pendingFollowUps,
          });
        }

        setPagination(response.pagination);
      } catch (error) {
        console.error('Error loading Email leads:', error);
        Alert.alert('Error', 'Failed to load Email leads');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [pagination.limit, searchQuery, statusFilter],
  );

  useFocusEffect(
    useCallback(() => {
      initializeScreen();
    }, [loadLeads]),
  );

  const initializeScreen = async () => {
    loadLeads(1, false);
    
    // Fetch subscription first to ensure we have the latest status
    let currentSubscription = null;
    try {
      const subResponse = await apiService.getUserSubscription();
      currentSubscription = subResponse.subscription;
      setUserSubscription(currentSubscription);
    } catch (error) {
      console.error('Error fetching subscription:', error);
    }

    // Then fetch bot status and validate against subscription
    setIsBotConfigLoading(true);
    try {
      const botConfigs = await apiService.getBotConfigs();
      const emailBot = botConfigs.botConfigs.find(
        (config: any) => config.botType === 'EMAIL',
      );
      
      if (emailBot) {
        setBotConfigId(emailBot.id);
        
        let shouldBeActive = emailBot.isActive;
        
        // Validation: If active but user is free/inactive, force false
        const isFreePlan = !currentSubscription || 
                           currentSubscription.status !== 'ACTIVE' || 
                           (currentSubscription.subscriptionPlan?.name?.toLowerCase().includes('free') ?? true);

        if (shouldBeActive && isFreePlan) {
            console.log('[EmailLeads] Bot is active but user is Free. Forcing OFF.');
            shouldBeActive = false;
            // Optionally sync this correction to backend
            apiService.updateBotConfig(emailBot.id, { isActive: false }).catch(err => console.error('Auto-correction failed', err));
        }

        setGlobalAiEnabled(shouldBeActive);
      }
    } catch (error) {
      console.error('Error fetching bot status:', error);
    } finally {
      setIsBotConfigLoading(false);
    }
  };

  const handleGlobalAiToggle = async (value: boolean) => {
    // Check subscription before allowing enablement
    if (value) {
       const isFreePlan = !userSubscription || 
                          userSubscription.status !== 'ACTIVE' || 
                          (userSubscription.subscriptionPlan?.name?.toLowerCase().includes('free') ?? true);
       
       if (isFreePlan) {
          Alert.alert(
            'Upgrade Required',
            'AI Auto-Reply is a premium feature. Please upgrade to Basic or Pro plan.',
            [
              { text: 'Cancel', style: 'cancel' },
              { 
                text: 'Upgrade', 
                onPress: () => navigation.navigate('SubscriptionPlans' as any) 
              }
            ]
          );
          return;
       }
    }

    if (!botConfigId) {
      await initializeScreen();
      if (!botConfigId) return;
    }

    setGlobalAiEnabled(value); // Optimistic update
    
    try {
      await apiService.updateBotConfig(botConfigId!, { isActive: value });
    } catch (error) {
      console.error('Error updating bot status:', error);
      setGlobalAiEnabled(!value); // Revert on error
      Alert.alert('Error', 'Failed to update AI Reply status');
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadLeads(1, false);
  };

  const loadMore = () => {
    if (pagination.page < pagination.pages && !loading) {
      loadLeads(pagination.page + 1, true);
    }
  };

  const handleSearch = (text: string) => {
    setSearchQuery(text);
  };

  const fetchChatMessages = async (email: string) => {
    if (!email) return;

    setFetchingMessages(true);
    try {
      const response = await apiService.getEmailChatHistory(email);
      setChatMessages(response.chatHistory || []);
    } catch (error) {
      console.error('Error fetching chat messages:', error);
      setChatMessages([]);
    } finally {
      setFetchingMessages(false);
    }
  };

  const fetchBotConfigId = async () => {
    try {
      const botConfigs = await apiService.getBotConfigs();
      // Find the first active Email bot config
      const emailBot = botConfigs.botConfigs.find(
        (config: any) => config.botType === 'EMAIL' && config.isActive,
      );
      if (emailBot) {
        setBotConfigId(emailBot.id);
        return emailBot.id;
      }
    } catch (error) {
      console.error('Error fetching bot config:', error);
    }
    return null;
  };

  const handleChatPress = useCallback(
    async (lead: Lead) => {
      setSelectedLead(lead);
      setShowChatModal(true);
      setChatMessages([]);
      // TODO: Fetch current AI auto-reply status for this lead
      // For now, default to false
      setAiAutoReplyEnabled(false);

      // Fetch bot config ID first
      await fetchBotConfigId();

      // Fetch chat messages
      if (lead.email) {
        fetchChatMessages(lead.email);
      }

      // Animate modal entrance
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
      setReplyMessage('');
      setAiAutoReplyEnabled(false);
      setChatMessages([]);
    });
  };

  const sendReply = async () => {
    if (!selectedLead || !replyMessage.trim()) return;

    setChatLoading(true);
    try {
      // Use the fetched bot config ID, or fetch it if not available
      let configId = botConfigId;
      if (!configId) {
        configId = await fetchBotConfigId();
      }

      if (!configId) {
        Alert.alert('Error', 'No active Email bot configuration found');
        return;
      }

      await apiService.sendEmailManualReply({
        leadId: selectedLead.email!,
        to: selectedLead.email!,
        message: replyMessage,
      });
      setReplyMessage('');
      Alert.alert('Success', 'Email sent successfully');

      // Refresh chat messages after sending reply
      if (selectedLead.email) {
        await fetchChatMessages(selectedLead.email);
      }
    } catch (error) {
      console.error('Error sending reply:', error);
      Alert.alert('Error', 'Failed to send email');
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
          isOutgoing
            ? styles.outgoingMessageContainer
            : styles.incomingMessageContainer,
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            isOutgoing
              ? isDarkMode
                ? styles.outgoingMessageDark
                : styles.outgoingMessageLight
              : isDarkMode
              ? styles.incomingMessageDark
              : styles.incomingMessageLight,
          ]}
        >
          {item.subject && (
            <Text
              style={[
                styles.messageSubject,
                isOutgoing
                  ? isDarkMode
                    ? styles.outgoingMessageSubjectDark
                    : styles.outgoingMessageSubjectLight
                  : isDarkMode
                  ? styles.incomingMessageSubjectDark
                  : styles.incomingMessageSubjectLight,
              ]}
            >
              Subject: {item.subject}
            </Text>
          )}
          <Text
            style={[
              styles.messageText,
              isOutgoing
                ? isDarkMode
                  ? styles.outgoingMessageTextDark
                  : styles.outgoingMessageTextLight
                : isDarkMode
                ? styles.incomingMessageTextDark
                : styles.incomingMessageTextLight,
            ]}
          >
            {item.message || item.response}
          </Text>
          <Text
            style={[
              styles.messageTime,
              isOutgoing
                ? isDarkMode
                  ? styles.outgoingMessageTimeDark
                  : styles.outgoingMessageTimeLight
                : isDarkMode
                ? styles.incomingMessageTimeDark
                : styles.incomingMessageTimeLight,
            ]}
          >
            {new Date(item.sentAt || item.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>
      </View>
    );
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
          📧 Email Leads
        </Text>
        <View style={styles.statsGrid}>
          <StatCard
            title="Email Leads"
            value={stats.totalLeads}
            subtitle={visibility ? `Plan: ${visibility.totalCountInDb}/${visibility.visibilityLimit}` : "Email users"}
            color="#ea4335" // Gmail red
            isDarkMode={isDarkMode}
          />
          <StatCard
            title="Qualified Leads"
            value={stats.qualifiedLeads}
            subtitle="High/Medium"
            color="#5D3FD3" // Purple
            isDarkMode={isDarkMode}
          />
          <StatCard
            title="Pending Follow-ups"
            value={stats.pendingFollowUps}
            subtitle="Requires action"
            color="#FF6EC7" // Accent pink
            isDarkMode={isDarkMode}
          />
        </View>
      </View>

      {/* Access / Limit Banner */}
      {(() => {
        const isExpired = userSubscription?.status === 'EXPIRED';
        const isFreePlan = !userSubscription ||
          (userSubscription.status !== 'ACTIVE' &&
           userSubscription.status !== 'TRIALING' &&
           userSubscription.status !== 'PAST_DUE');
        const noAccess = isFreePlan && !isExpired;

        if (isExpired) {
          return (
            <TouchableOpacity
              style={[styles.visibilityBanner, { backgroundColor: '#7C3AED' }]}
              onPress={() => navigation.navigate('SubscriptionPlans' as never)}
            >
              <Text style={styles.visibilityBannerText}>
                ⚠️ Your subscription has expired. Renew to access Email leads & messages.
                <Text style={styles.upgradeLink}> Renew Now →</Text>
              </Text>
            </TouchableOpacity>
          );
        }
        if (noAccess) {
          return (
            <TouchableOpacity
              style={[styles.visibilityBanner, { backgroundColor: '#1A1F71' }]}
              onPress={() => navigation.navigate('SubscriptionPlans' as never)}
            >
              <Text style={styles.visibilityBannerText}>
                🔒 Email Leads require Basic or Pro plan.
                <Text style={styles.upgradeLink}> Upgrade →</Text>
              </Text>
            </TouchableOpacity>
          );
        }
        if (visibility?.isLimited) {
          return (
            <TouchableOpacity
              style={styles.visibilityBanner}
              onPress={() => navigation.navigate('SubscriptionPlans' as never)}
            >
              <View style={styles.visibilityBannerContent}>
                <Text style={styles.visibilityBannerText}>
                  Plan limit: {visibility.totalCountInDb}/{visibility.visibilityLimit} total leads used.
                  <Text style={styles.upgradeLink}> Upgrade for more →</Text>
                </Text>
              </View>
            </TouchableOpacity>
          );
        }
        return null;
      })()}

      {/* Search */}
      <View
        style={[
          styles.searchContainer,
          isDarkMode ? styles.darkSearchContainer : styles.lightSearchContainer,
        ]}
      >
        <View style={styles.searchHeader}>
          <Text
            style={[
              styles.searchTitle,
              isDarkMode ? styles.darkText : styles.lightText,
            ]}
          >
            Search
          </Text>
          <View style={styles.globalToggleContainer}>
            <Text
              style={[
                styles.globalToggleLabel,
                isDarkMode ? styles.darkStatSubtitle : styles.lightStatSubtitle,
              ]}
            >
              AI Reply
            </Text>
            <Switch
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={globalAiEnabled ? '#f5dd4b' : '#f4f3f4'}
              ios_backgroundColor="#3e3e3e"
              onValueChange={handleGlobalAiToggle}
              value={globalAiEnabled}
              disabled={isBotConfigLoading}
              style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
            />
          </View>
        </View>
        <TextInput
          style={[
            styles.searchInput,
            isDarkMode ? styles.darkSearchInput : styles.lightSearchInput,
          ]}
          placeholder="Search Email leads by name or email..."
          placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
          value={searchQuery}
          onChangeText={handleSearch}
          selectionColor={isDarkMode ? '#FFFFFF' : '#1A1F71'}
        />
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
                ? 'Loading Email leads...'
                : 'No Email leads found'}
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
        contentContainerStyle={styles.listContent}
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
          {pagination.total} Email leads found
        </Text>
      </View>

      {/* Chat Modal */}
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
              <FlatList
                data={chatMessages}
                renderItem={renderMessage}
                keyExtractor={(item, index) => `${item.id || index}`}
                style={[
                  styles.chatScrollView,
                  isDarkMode
                    ? styles.darkChatScrollView
                    : styles.lightChatScrollView,
                ]}
                contentContainerStyle={styles.chatScrollContent}
                ref={ref => {
                  if (ref) ref.scrollToEnd({ animated: true });
                }}
                ListHeaderComponent={fetchingMessages ? (
                  <Text
                    style={[
                      styles.loadingText,
                      isDarkMode
                        ? styles.darkLoadingText
                        : styles.lightLoadingText,
                    ]}
                  >
                    Loading messages...
                  </Text>
                ) : null}
                ListEmptyComponent={!fetchingMessages && chatMessages.length === 0 ? (
                  <View style={styles.emptyChatContainer}>
                    <Text
                      style={[
                        styles.noMessagesText,
                        isDarkMode
                          ? styles.darkNoMessagesText
                          : styles.lightNoMessagesText,
                      ]}
                    >
                      No messages yet
                    </Text>
                    <Text
                      style={[
                        styles.chatHintText,
                        isDarkMode
                          ? styles.darkChatHintText
                          : styles.lightChatHintText,
                      ]}
                    >
                      Send an email to start the conversation
                    </Text>
                  </View>
                ) : null}
                showsVerticalScrollIndicator={false}
              />

              {/* Chat Input Area */}
              <View
                style={[
                  styles.chatInputContainer,
                  isDarkMode
                    ? styles.darkChatInputContainer
                    : styles.lightChatInputContainer,
                ]}
              >
                <View
                  style={[
                    styles.chatInputInner,
                    isDarkMode
                      ? styles.darkChatInputInner
                      : styles.lightChatInputInner,
                  ]}
                >


                  {/* Message Input */}
                  <TextInput
                    style={[
                      styles.chatInput,
                      isDarkMode ? styles.darkChatInput : styles.lightChatInput,
                      {
                        height: Math.min(Math.max(40, messageInputHeight), 120),
                      },
                    ]}
                    placeholder="Type your email reply here..."
                    placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                    value={replyMessage}
                    onChangeText={setReplyMessage}
                    multiline
                    onContentSizeChange={event => {
                      setMessageInputHeight(
                        event.nativeEvent.contentSize.height,
                      );
                    }}
                    selectionColor={isDarkMode ? '#FFFFFF' : '#1A1F71'}
                  />
                  <TouchableOpacity
                    style={[
                      styles.sendButton,
                      !replyMessage.trim() && styles.disabledSendButton,
                      isDarkMode
                        ? styles.darkSendButton
                        : styles.lightSendButton,
                    ]}
                    onPress={sendReply}
                    disabled={!replyMessage.trim() || chatLoading}
                  >
                    <Text
                      style={[
                        styles.sendButtonText,
                        isDarkMode
                          ? styles.darkSendButtonText
                          : styles.lightSendButtonText,
                      ]}
                    >
                      {chatLoading ? '...' : '📤 Send'}
                    </Text>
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
    paddingHorizontal: 24,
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
    paddingHorizontal: 24,
    paddingVertical: 15,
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
    paddingHorizontal: 24,
    paddingVertical: 16,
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
    position: 'relative',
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
  emailId: {
    fontSize: 14,
    fontFamily: 'System',
  },
  darkEmailId: {
    color: '#B0B8D0',
  },
  lightEmailId: {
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
  // Chat button styles
  leadCardContent: {
    flex: 1,
  },
  chatButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  darkChatButton: {
    backgroundColor: '#ea4335',
  },
  lightChatButton: {
    backgroundColor: '#ea4335',
  },
  chatButtonText: {
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'System',
  },
  darkChatButtonText: {
    color: '#FFFFFF',
  },
  lightChatButtonText: {
    color: '#FFFFFF',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    height: '80%',
    backgroundColor: '#2C2F5A',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 0,
    overflow: 'hidden',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  chatScrollView: {
    flex: 1,
  },
  darkChatScrollView: {
    backgroundColor: '#2C2F5A',
  },
  lightChatScrollView: {
    backgroundColor: '#F8FAFF',
  },
  chatScrollContent: {
    padding: 16,
    paddingBottom: 120,
  },
  messagesList: {
    paddingBottom: 20,
  },
  messageContainer: {
    marginBottom: 10,
    maxWidth: '80%',
  },
  incomingMessageContainer: {
    alignSelf: 'flex-start',
  },
  outgoingMessageContainer: {
    alignSelf: 'flex-end',
  },
  messageBubble: {
    borderRadius: 18,
    padding: 12,
    maxWidth: '90%',
  },
  incomingMessageDark: {
    backgroundColor: '#24274A',
    borderBottomLeftRadius: 4,
  },
  incomingMessageLight: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    borderColor: '#EDF0F7',
    borderWidth: 1,
  },
  outgoingMessageDark: {
    backgroundColor: '#6C5CE7',
    borderBottomRightRadius: 4,
  },
  outgoingMessageLight: {
    backgroundColor: '#6C5CE7',
    borderBottomRightRadius: 4,
  },
  messageSubject: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
    fontFamily: 'System',
  },
  incomingMessageSubjectDark: {
    color: '#B0B8D0',
  },
  incomingMessageSubjectLight: {
    color: '#5C668C',
  },
  outgoingMessageSubjectDark: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  outgoingMessageSubjectLight: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  messageText: {
    fontSize: 14,
    lineHeight: 18,
    fontFamily: 'System',
  },
  incomingMessageTextDark: {
    color: '#FFFFFF',
  },
  incomingMessageTextLight: {
    color: '#1A1F71',
  },
  outgoingMessageTextDark: {
    color: '#FFFFFF',
  },
  outgoingMessageTextLight: {
    color: '#FFFFFF',
  },
  messageTime: {
    fontSize: 10,
    marginTop: 4,
    fontFamily: 'System',
  },
  incomingMessageTimeDark: {
    color: '#B0B8D0',
  },
  incomingMessageTimeLight: {
    color: '#5C668C',
  },
  outgoingMessageTimeDark: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  outgoingMessageTimeLight: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  chatInputContainer: {
    padding: 16,
    borderTopWidth: 1,
  },
  darkChatInputContainer: {
    backgroundColor: '#2C2F5A',
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  lightChatInputContainer: {
    backgroundColor: '#F8FAFF',
    borderTopColor: '#EDF0F7',
  },
  chatInputInner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 12,
  },
  darkChatInputInner: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  lightChatInputInner: {
    backgroundColor: '#FFFFFF',
    borderColor: '#EDF0F7',
    borderWidth: 1,
  },
  subjectInputContainer: {
    marginBottom: 8,
  },
  subjectInput: {
    height: 36,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    fontSize: 14,
    fontFamily: 'System',
  },
  darkSubjectInput: {
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    color: '#FFFFFF',
  },
  lightSubjectInput: {
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    color: '#FFFFFF',
  },
  listContent: {
    paddingBottom: 80,
  },
  loadingText: {
    fontSize: 14,
    textAlign: 'center',
    fontFamily: 'System',
  },
  darkLoadingText: {
    color: '#B0B8D0',
  },
  lightLoadingText: {
    color: '#5C668C',
  },
  emptyChatContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  noMessagesText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    fontFamily: 'System',
  },
  darkNoMessagesText: {
    color: '#B0B8D0',
  },
  lightNoMessagesText: {
    color: '#5C668C',
  },
  chatHintText: {
    fontSize: 14,
    textAlign: 'center',
    fontFamily: 'System',
  },
  darkChatHintText: {
    color: '#B0B8D0',
  },
  lightChatHintText: {
    color: '#5C668C',
  },
  chatInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    fontFamily: 'System',
    maxHeight: 120,
  },
  darkChatInput: {
    color: '#FFFFFF',
  },
  lightChatInput: {
    color: '#1A1F71',
  },
  sendButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 15,
  },
  disabledSendButton: {
    opacity: 0.5,
  },
  darkSendButton: {
    backgroundColor: '#6C5CE7',
  },
  lightSendButton: {
    backgroundColor: '#6C5CE7',
  },
  sendButtonText: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'System',
  },
  darkSendButtonText: {
    color: '#FFFFFF',
  },
  lightSendButtonText: {
    color: '#FFFFFF',
  },
  searchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  searchTitle: {
    fontSize: 18,
    fontWeight: '700',
    fontFamily: 'System',
  },
  globalToggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  globalToggleLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
    fontFamily: 'System',
  },
});

export default EmailLeadsScreen;
