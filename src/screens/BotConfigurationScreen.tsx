import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Switch,
  Platform,
  Clipboard,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../auth/AuthContext';
import { apiService } from '../utils/api';
import { Image } from 'react-native';

const telegramIcon = require('../assets/telegram.jpg');
const whatsappIcon = require('../assets/whatsapp.jpg');

interface BotConfig {
  id: string;
  botType: 'TELEGRAM' | 'WHATSAPP' | 'EMAIL';

  isActive: boolean;
  telegramBotToken?: string;
  telegramBotUsername?: string;
  whatsappAccessToken?: string;
  whatsappPhoneNumberId?: string;
  whatsappVerifyToken?: string;
  whatsappBusinessAccountId?: string;
  whatsappAppSecret?: string;
  emailProvider?: string;
  emailAddress?: string;
  emailPassword?: string;
  emailImapHost?: string;
  emailImapPort?: number;
  emailSmtpHost?: string;
  emailSmtpPort?: number;
  emailInstructions?: string;
  lastTested?: string;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

// --- Reusable Components ---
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

const BotConfigCard = ({
  config,
  onUpdate,
  isDarkMode,
}: {
  config: BotConfig;
  onUpdate: (id: string, updates: any) => void;
  isDarkMode: boolean;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [formData, setFormData] = useState(config);

  const handleSave = () => {
    onUpdate(config.id, formData);
  };

  /* REPLACING getBotTypeIcon usage */
  const renderBotIcon = (botType: string) => {
    if (botType === 'TELEGRAM') {
      return <Image source={telegramIcon} style={{ width: 40, height: 40, borderRadius: 20 }} />;
    } else if (botType === 'WHATSAPP') {
      return <Image source={whatsappIcon} style={{ width: 40, height: 40, borderRadius: 20 }} />;
    } else if (botType === 'EMAIL') {
      return (
        <Text style={[styles.botIcon, isDarkMode ? styles.darkBotIcon : styles.lightBotIcon]}>
          📧
        </Text>
      );
    }
    return (
      <Text style={[styles.botIcon, isDarkMode ? styles.darkBotIcon : styles.lightBotIcon]}>
        🤖
      </Text>
    );
  };

  return (
    <View
      style={[
        styles.configCard,
        isDarkMode ? styles.darkConfigCard : styles.lightConfigCard,
      ]}
    >
      <TouchableOpacity
        style={[
          styles.configHeader,
          isDarkMode ? styles.darkConfigHeader : styles.lightConfigHeader,
        ]}
        onPress={() => setIsExpanded(!isExpanded)}
      >
        <View style={styles.configHeaderLeft}>
          <View style={{ marginRight: 12 }}>
            {renderBotIcon(config.botType)}
          </View>
          <View>
            <Text
              style={[
                styles.botType,
                isDarkMode ? styles.darkBotType : styles.lightBotType,
              ]}
            >
              {config.botType}
            </Text>
            <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: config.isActive ? '#25D366' : '#FF4D4D' }]} />
              <Text
                style={[
                  styles.botStatus,
                  isDarkMode ? styles.darkBotStatus : styles.lightBotStatus,
                ]}
              >
                {config.isActive ? 'Active' : 'Inactive'}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.configHeaderRight}>
          <Switch
            value={formData.isActive}
            onValueChange={(value) => {
              const newFormData = { ...formData, isActive: value };
              setFormData(newFormData);
              onUpdate(config.id, { isActive: value });
            }}
            trackColor={{ false: '#767577', true: '#25D366' }}
            thumbColor={formData.isActive ? '#ffffff' : '#f4f3f4'}
            style={{ marginRight: 12 }}
          />
          <Text
            style={[
              styles.expandIcon,
              isDarkMode ? styles.darkExpandIcon : styles.lightExpandIcon,
            ]}
          >
            {isExpanded ? '▼' : '▶'}
          </Text>
        </View>
      </TouchableOpacity>
      {isExpanded && (
        <View style={styles.configContent}>
          {config.botType === 'TELEGRAM' && (
            <View style={styles.formSection}>
              <Text
                style={[
                  styles.sectionTitle,
                  isDarkMode
                    ? styles.darkSectionTitle
                    : styles.lightSectionTitle,
                ]}
              >
                Telegram Configuration
              </Text>
              <TextInput
                style={[
                  styles.input,
                  isDarkMode ? styles.darkInput : styles.lightInput,
                ]}
                placeholder="Bot Token"
                placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                value={formData.telegramBotToken || ''}
                onChangeText={value =>
                  setFormData({ ...formData, telegramBotToken: value })
                }
                secureTextEntry
              />
              <TextInput
                style={[
                  styles.input,
                  isDarkMode ? styles.darkInput : styles.lightInput,
                ]}
                placeholder="Bot Username (@your_bot)"
                placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                value={formData.telegramBotUsername || ''}
                onChangeText={value =>
                  setFormData({ ...formData, telegramBotUsername: value })
                }
              />
            </View>
          )}
          {config.botType === 'WHATSAPP' && (
            <View style={styles.formSection}>
              <Text
                style={[
                  styles.sectionTitle,
                  isDarkMode
                    ? styles.darkSectionTitle
                    : styles.lightSectionTitle,
                ]}
              >
                WhatsApp Configuration
              </Text>
              <TextInput
                style={[
                  styles.input,
                  isDarkMode ? styles.darkInput : styles.lightInput,
                ]}
                placeholder="Access Token"
                placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                value={formData.whatsappAccessToken || ''}
                onChangeText={value =>
                  setFormData({ ...formData, whatsappAccessToken: value })
                }
                secureTextEntry
              />
              <TextInput
                style={[
                  styles.input,
                  isDarkMode ? styles.darkInput : styles.lightInput,
                ]}
                placeholder="Phone Number ID"
                placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                value={formData.whatsappPhoneNumberId || ''}
                onChangeText={value =>
                  setFormData({ ...formData, whatsappPhoneNumberId: value })
                }
              />
              <View style={styles.inputContainer}>
                <TextInput
                  style={[
                    styles.input,
                    styles.readOnlyInput,
                    isDarkMode ? styles.darkInput : styles.lightInput,
                  ]}
                  placeholder="Verify Token (Auto-generated)"
                  placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                  value={formData.whatsappVerifyToken || 'Not set'}
                  editable={false}
                  selectTextOnFocus={true}
                />
                <TouchableOpacity
                  style={[styles.copyButton, { backgroundColor: '#6C5CE7' }]}
                  onPress={() => {
                    const token = formData.whatsappVerifyToken || '';
                    if (token && token !== 'Not set') {
                      Clipboard.setString(token);
                      Alert.alert('Copied', 'Verify Token copied to clipboard');
                    }
                  }}
                >
                  <Text style={styles.copyButtonText}>Copy</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          {config.botType === 'EMAIL' && (
            <View style={styles.formSection}>
              <Text
                style={[
                  styles.sectionTitle,
                  isDarkMode
                    ? styles.darkSectionTitle
                    : styles.lightSectionTitle,
                ]}
              >
                Email Configuration
              </Text>
              <TextInput
                style={[
                  styles.input,
                  isDarkMode ? styles.darkInput : styles.lightInput,
                ]}
                placeholder="Provider (Gmail, Outlook, etc.)"
                placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                value={formData.emailProvider || ''}
                onChangeText={value =>
                  setFormData({ ...formData, emailProvider: value })
                }
              />
              <TextInput
                style={[
                  styles.input,
                  isDarkMode ? styles.darkInput : styles.lightInput,
                ]}
                placeholder="Email Address"
                placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                value={formData.emailAddress || ''}
                onChangeText={value =>
                  setFormData({ ...formData, emailAddress: value })
                }
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <TextInput
                style={[
                  styles.input,
                  isDarkMode ? styles.darkInput : styles.lightInput,
                ]}
                placeholder="Password/App Password"
                placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                value={formData.emailPassword || ''}
                onChangeText={value =>
                  setFormData({ ...formData, emailPassword: value })
                }
                secureTextEntry
              />
              <View style={styles.rowInputs}>
                <TextInput
                  style={[
                    styles.input,
                    styles.halfInput,
                    isDarkMode ? styles.darkInput : styles.lightInput,
                  ]}
                  placeholder="IMAP Host"
                  placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                  value={formData.emailImapHost || ''}
                  onChangeText={value =>
                    setFormData({ ...formData, emailImapHost: value })
                  }
                />
                <TextInput
                  style={[
                    styles.input,
                    styles.halfInput,
                    isDarkMode ? styles.darkInput : styles.lightInput,
                  ]}
                  placeholder="IMAP Port"
                  placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                  value={formData.emailImapPort?.toString() || ''}
                  onChangeText={value =>
                    setFormData({
                      ...formData,
                      emailImapPort: parseInt(value) || undefined,
                    })
                  }
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.rowInputs}>
                <TextInput
                  style={[
                    styles.input,
                    styles.halfInput,
                    isDarkMode ? styles.darkInput : styles.lightInput,
                  ]}
                  placeholder="SMTP Host"
                  placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                  value={formData.emailSmtpHost || ''}
                  onChangeText={value =>
                    setFormData({ ...formData, emailSmtpHost: value })
                  }
                />
                <TextInput
                  style={[
                    styles.input,
                    styles.halfInput,
                    isDarkMode ? styles.darkInput : styles.lightInput,
                  ]}
                  placeholder="SMTP Port"
                  placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                  value={formData.emailSmtpPort?.toString() || ''}
                  onChangeText={value =>
                    setFormData({
                      ...formData,
                      emailSmtpPort: parseInt(value) || undefined,
                    })
                  }
                  keyboardType="numeric"
                />
              </View>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  isDarkMode ? styles.darkInput : styles.lightInput,
                ]}
                placeholder="Email Instructions"
                placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
                value={formData.emailInstructions || ''}
                onChangeText={value =>
                  setFormData({ ...formData, emailInstructions: value })
                }
                multiline
                numberOfLines={3}
              />
            </View>
          )}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[
                styles.saveButton,
                isDarkMode ? styles.darkDeleteButton : styles.lightDeleteButton,
                { backgroundColor: '#FF4D4D', marginRight: 10 }
              ]}
              onPress={() => onUpdate(config.id, null)} // Pass null to indicate deletion
            >
              <Text style={styles.saveButtonText}>Delete</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.saveButton,
                isDarkMode ? styles.darkSaveButton : styles.lightSaveButton,
              ]}
              onPress={handleSave}
            >
              <Text
                style={[
                  styles.saveButtonText,
                  isDarkMode
                    ? styles.darkSaveButtonText
                    : styles.lightSaveButtonText,
                ]}
              >
                Save
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const BotConfigurationScreen = () => {
  const navigation = useNavigation();
  const { isDarkMode } = useTheme();
  const { user, isGuest } = useAuth();
  const [configs, setConfigs] = useState<BotConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [userSubscription, setUserSubscription] = useState<any>(null);

  // Simple Telegram Bot Form
  const [showSimpleForm, setShowSimpleForm] = useState(false);
  const [simpleFormData, setSimpleFormData] = useState({
    telegramBotToken: '',
    telegramBotUsername: '',
  });
  const [simpleFormLoading, setSimpleFormLoading] = useState(false);
  const [showTelegramGuide, setShowTelegramGuide] = useState(false); // New state for guide

  // Simple WhatsApp Bot Form
  const [showWhatsappSimpleForm, setShowWhatsappSimpleForm] = useState(false);
  const [whatsappSimpleFormData, setWhatsappSimpleFormData] = useState({
    userId: user?.uid || '',
    botName: '',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
    whatsappAccessToken: '',
    whatsappPhoneNumberId: '',
    isActive: true,
    botInstructions:
      'You are a helpful assistant that provides quick and accurate responses to user questions.',
  });
  const [whatsappSimpleFormLoading, setWhatsappSimpleFormLoading] =
    useState(false);
  const [showWhatsappGuide, setShowWhatsappGuide] = useState(false); // New state for guide
  const [showWhatsappWebhookInfo, setShowWhatsappWebhookInfo] = useState(false); // State for webhook info visibility

  // Simple Email Bot Form
  const [showEmailSimpleForm, setShowEmailSimpleForm] = useState(false);
  const [emailSimpleFormData, setEmailSimpleFormData] = useState({
    emailAddress: '',
    emailPassword: '',
    emailImapHost: 'imap.gmail.com',
    emailSmtpHost: 'smtp.gmail.com',
  });
  const [emailSimpleFormLoading, setEmailSimpleFormLoading] = useState(false);
  const [showEmailGuide, setShowEmailGuide] = useState(false); // New state for guide

  useEffect(() => {
    loadBotConfigs();
    fetchSubscription();
  }, []);

  const fetchSubscription = async () => {
    try {
      const response = await apiService.getUserSubscription();
      setUserSubscription(response.subscription);
    } catch (error) {
      console.error('Error fetching subscription:', error);
    }
  };

  const loadBotConfigs = async () => {
    try {
      const response = await apiService.getBotConfigs();
      setConfigs(response.botConfigs);
    } catch (error) {
      console.error('Error loading bot configs:', error);
      Alert.alert('Error', 'Failed to load bot configurations');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateConfig = async (id: string, updates: any) => {
    // If updates is null, it means we want to delete
    if (updates === null) {
      Alert.alert(
        'Delete Bot',
        'Are you sure you want to delete this bot? This action cannot be undone and the bot will stop working immediately.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                // Determine bot type for this config to show specific message if needed
                const configToDelete = configs.find(c => c.id === id);
                console.log('Deleting bot:', configToDelete?.botType);

                await apiService.deleteBotConfig(id);
                Alert.alert('Success', 'Bot deleted successfully');
                loadBotConfigs(); // Reload configs to remove from list
              } catch (error) {
                console.error('Error deleting bot config:', error);
                Alert.alert('Error', 'Failed to delete bot configuration');
              }
            },
          },
        ],
      );
      return;
    }

    try {
      // Optimistic update for immediate feedback
      setConfigs(prevConfigs =>
        prevConfigs.map(config =>
          config.id === id ? { ...config, ...updates } : config,
        ),
      );

      await apiService.updateBotConfig(id, updates);
      Alert.alert('Success', 'Bot configuration updated successfully');
      loadBotConfigs(); // Reload to ensure sync with server
    } catch (error) {
      console.error('Error updating bot config:', error);
      Alert.alert('Error', 'Failed to update bot configuration');
      loadBotConfigs(); // Revert on error
    }
  };

  const handleSimpleBotSubmit = async () => {
    // Telegram bot is available for all plans — no subscription check needed
    if (!simpleFormData.telegramBotToken) {
      Alert.alert('Error', 'Bot token is required!');
      return;
    }
    setSimpleFormLoading(true);
    try {
      // Use authenticated user's information
      const userData = {
        botName: `Bot_${Date.now()}`,
        ownerName: user?.displayName || 'User',
        ownerEmail: user?.email || '',
        ownerPhone: '',
        telegramBotToken: simpleFormData.telegramBotToken,
        telegramBotUsername: simpleFormData.telegramBotUsername,
        isActive: true, // AI reply ON by default
      };
      const response = await apiService.saveSimpleBotConfig(userData);
      Alert.alert(
        'Success',
        `Telegram bot created successfully!,${
          response.botConfig ? ` ID: ${response.botConfig.id}` : ''
        }`,
      );
      setSimpleFormData({
        telegramBotToken: '',
        telegramBotUsername: '',
      });
      setShowSimpleForm(false);
      loadBotConfigs(); // Reload to show new bot immediately
    } catch (error) {
      console.error('Error creating simple bot:', error);
      Alert.alert(
        'Error',
        'Failed to create bot. Please check your token and try again.',
      );
    } finally {
      setSimpleFormLoading(false);
    }
  };

  const handleWhatsappSimpleBotSubmit = async () => {
    // WhatsApp requires Basic or Pro plan
    if (!planAllowsWhatsApp) {
      Alert.alert(
        'Upgrade Required',
        'WhatsApp Bot is available on Basic and Pro plans. Upgrade to unlock.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => (navigation as any).navigate('SubscriptionPlans') }
        ]
      );
      return;
    }

    if (
      !whatsappSimpleFormData.whatsappAccessToken ||
      !whatsappSimpleFormData.whatsappPhoneNumberId
    ) {
      Alert.alert('Error', 'Access token and phone number ID are required!');
      return;
    }
    setWhatsappSimpleFormLoading(true);
    try {
      // Check if WhatsApp config already exists
      const existingConfigs = configs.filter(
        config => config.botType === 'WHATSAPP',
      );
      let response;
      if (existingConfigs.length > 0) {
        // Update existing configuration
        const existingConfig = existingConfigs[0];
        response = await apiService.updateBotConfig(existingConfig.id, {
          whatsappAccessToken: whatsappSimpleFormData.whatsappAccessToken,
          whatsappPhoneNumberId: whatsappSimpleFormData.whatsappPhoneNumberId,
          whatsappBusinessAccountId: '',
          whatsappAppSecret: '',
          whatsappInstructions: whatsappSimpleFormData.botInstructions,
          isActive: whatsappSimpleFormData.isActive,
        });
        Alert.alert(
          'Success',
          `WhatsApp Bot configuration updated successfully!`,
        );
      } else {
        // Create new configuration
        response = await apiService.createBotConfig({
          botType: 'WHATSAPP',
          whatsappAccessToken: whatsappSimpleFormData.whatsappAccessToken,
          whatsappPhoneNumberId: whatsappSimpleFormData.whatsappPhoneNumberId,
          whatsappBusinessAccountId: '',
          whatsappAppSecret: '',
          whatsappInstructions: whatsappSimpleFormData.botInstructions,
          isActive: whatsappSimpleFormData.isActive,
        });
        Alert.alert(
          'Success',
          `WhatsApp Bot "${
            whatsappSimpleFormData.botName
          }" created successfully!,${
            response.botConfig ? ` ID: ${response.botConfig.id}` : ''
          }`,
        );
      }
      // Update the configs state with the new/updated config to show token immediately
      if (response.botConfig) {
        setConfigs(prevConfigs => {
          const existingIndex = prevConfigs.findIndex(
            c => c.id === response.botConfig.id,
          );
          if (existingIndex >= 0) {
            // Update existing config
            const updatedConfigs = [...prevConfigs];
            updatedConfigs[existingIndex] = response.botConfig;
            return updatedConfigs;
          } else {
            // Add new config
            return [...prevConfigs, response.botConfig];
          }
        });
      }

      // If setup info is available (for WhatsApp), update the config with verify token
      if (response.setup && response.setup.verifyToken) {
        setConfigs(prevConfigs => {
          return prevConfigs.map(config =>
            config.botType === 'WHATSAPP'
              ? { ...config, whatsappVerifyToken: response.setup.verifyToken }
              : config,
          );
        });
      }

      // Show webhook info after success
      setShowWhatsappWebhookInfo(true);
      loadBotConfigs(); // Also reload in background for consistency
    } catch (error: any) {
      console.error('Error saving WhatsApp bot:', error);
      if (error.response?.status === 403) {
        const err = error.response.data;
        Alert.alert(
          err.isExpired ? 'Subscription Expired' : 'Upgrade Required',
          err.error || 'WhatsApp Bot requires Basic or Pro plan.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: err.isExpired ? 'Renew' : 'Upgrade', onPress: () => (navigation as any).navigate('SubscriptionPlans') }
          ]
        );
      } else {
        Alert.alert('Error', 'Failed to save WhatsApp bot configuration. Please check your credentials and try again.');
      }
    } finally {
      setWhatsappSimpleFormLoading(false);
    }
  };

  const handleEmailSimpleBotSubmit = async () => {
    // Email bot requires Basic or Pro plan
    if (!planAllowsEmail) {
      Alert.alert(
        'Upgrade Required',
        'Email Bot is available on Basic and Pro plans. Upgrade to unlock.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => (navigation as any).navigate('SubscriptionPlans') }
        ]
      );
      return;
    }

    if (
      !emailSimpleFormData.emailAddress ||
      !emailSimpleFormData.emailPassword ||
      !emailSimpleFormData.emailImapHost ||
      !emailSimpleFormData.emailSmtpHost
    ) {
      Alert.alert(
        'Error',
        'Email address, password, IMAP host, and SMTP host are required!',
      );
      return;
    }
    setEmailSimpleFormLoading(true);
    try {
      // Check if Email config already exists
      const existingConfigs = configs.filter(
        config => config.botType === 'EMAIL',
      );
      let response;
      if (existingConfigs.length > 0) {
        // Update existing configuration
        const existingConfig = existingConfigs[0];
        response = await apiService.updateBotConfig(existingConfig.id, {
          emailAddress: emailSimpleFormData.emailAddress,
          emailPassword: emailSimpleFormData.emailPassword,
          emailImapHost: emailSimpleFormData.emailImapHost,
          emailSmtpHost: emailSimpleFormData.emailSmtpHost,
          emailImapPort: 993,
          emailSmtpPort: 587,
          emailInstructions:
            'You are a helpful assistant that provides quick and accurate responses to user questions.',
          isActive: true,
        });
        Alert.alert('Success', `Email Bot configuration updated successfully!`);
      } else {
        // Create new configuration
        response = await apiService.createBotConfig({
          botType: 'EMAIL',
          emailAddress: emailSimpleFormData.emailAddress,
          emailPassword: emailSimpleFormData.emailPassword,
          emailImapHost: emailSimpleFormData.emailImapHost,
          emailSmtpHost: emailSimpleFormData.emailSmtpHost,
          emailImapPort: 993,
          emailSmtpPort: 587,
          emailInstructions:
            'You are a helpful assistant that provides quick and accurate responses to user questions.',
          isActive: true,
        });
        Alert.alert(
          'Success',
          `Email Bot created successfully!,${
            response.botConfig ? ` ID: ${response.botConfig.id}` : ''
          }`,
        );
      }
      // Reset form and reload configs
      setEmailSimpleFormData({
        emailAddress: '',
        emailPassword: '',
        emailImapHost: 'imap.gmail.com',
        emailSmtpHost: 'smtp.gmail.com',
      });
      setShowEmailSimpleForm(false);
      loadBotConfigs(); // Reload to show updated config
    } catch (error: any) {
      console.error('Error saving Email bot:', error);
      if (error.response?.status === 403) {
        const err = error.response.data;
        Alert.alert(
          err.isExpired ? 'Subscription Expired' : 'Upgrade Required',
          err.error || 'Email Bot requires Basic or Pro plan.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: err.isExpired ? 'Renew' : 'Upgrade', onPress: () => (navigation as any).navigate('SubscriptionPlans') }
          ]
        );
      } else {
        Alert.alert('Error', 'Failed to save Email bot configuration. Please check your credentials and try again.');
      }
    } finally {
      setEmailSimpleFormLoading(false);
    }
  };

  // Check for existing bot types to prevent duplicate creation
  const hasTelegramBot = configs.some(config => config.botType === 'TELEGRAM');
  const hasWhatsappBot = configs.some(config => config.botType === 'WHATSAPP');
  const hasEmailBot = configs.some(config => config.botType === 'EMAIL');

  // Plan-based creation rights — read from the subscription plan flags
  // Free: Telegram only, Basic/Pro: all three
  // Expired: show existing bots (creation falls to flag check below)
  const planAllowsWhatsApp = userSubscription?.subscriptionPlan?.hasWhatsappBot ?? false;
  const planAllowsEmail = userSubscription?.subscriptionPlan?.hasEmailIntegration ?? false;
  // Telegram is always allowed (Free and paid)
  const planAllowsTelegram = true;

  const totalBots = configs.length;
  const telegramBots = configs.filter(c => c.botType === 'TELEGRAM').length;
  const whatsappBots = configs.filter(c => c.botType === 'WHATSAPP').length;
  const emailBots = configs.filter(c => c.botType === 'EMAIL').length;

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
        <Text
          style={[
            styles.loadingText,
            isDarkMode ? styles.darkLoadingText : styles.lightLoadingText,
          ]}
        >
          Loading bot configurations...
        </Text>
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
            isDarkMode ? styles.darkText : styles.lightText,
          ]}
        >
          Bot Configuration
        </Text>
        <Text
          style={[
            styles.subtitle,
            isDarkMode ? styles.darkSubtitle : styles.lightSubtitle,
          ]}
        >
          Manage your Telegram, WhatsApp, and Email bots
        </Text>
      </View>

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
          Your Bots Overview
        </Text>
        <View style={styles.statsGrid}>
          <StatCard
            title="Total Bots"
            value={totalBots}
            subtitle="All types"
            color="#6C5CE7" // Primary indigo
            isDarkMode={isDarkMode}
          />
          <StatCard
            title="Telegram"
            value={telegramBots}
            subtitle="Active bots"
            color="#0088cc" // Telegram blue
            isDarkMode={isDarkMode}
          />
          <StatCard
            title="WhatsApp"
            value={whatsappBots}
            subtitle="Active bots"
            color="#25D366" // WhatsApp green
            isDarkMode={isDarkMode}
          />
          <StatCard
            title="Email"
            value={emailBots}
            subtitle="Active bots"
            color="#ea4335" // Gmail red
            isDarkMode={isDarkMode}
          />
        </View>
      </View>

      {/* Quick Actions Section */}
      <View
        style={[
          styles.quickActionsContainer,
          isDarkMode
            ? styles.darkQuickActionsContainer
            : styles.lightQuickActionsContainer,
        ]}
      >
        <Text
          style={[
            styles.quickActionsTitle,
            isDarkMode ? styles.darkText : styles.lightText,
          ]}
        >
          Quick Actions
        </Text>
        <View style={styles.quickActionButtons}>
          {/* Telegram: available to all plans — only show if not yet created */}
          {!hasTelegramBot && (
            <TouchableOpacity
              style={[styles.quickActionButton, { backgroundColor: '#0088cc' }]}
              onPress={() => {
                setShowSimpleForm(true);
                setShowWhatsappSimpleForm(false);
                setShowEmailSimpleForm(false);
                setShowTelegramGuide(false);
              }}
            >
              <Text style={styles.quickActionButtonText}>+ Telegram Bot</Text>
            </TouchableOpacity>
          )}
          {/* WhatsApp: Basic/Pro only */}
          {!hasWhatsappBot && (
            planAllowsWhatsApp ? (
              <TouchableOpacity
                style={[styles.quickActionButton, { backgroundColor: '#25D366' }]}
                onPress={() => {
                  setShowWhatsappSimpleForm(true);
                  setShowSimpleForm(false);
                  setShowEmailSimpleForm(false);
                  setShowWhatsappGuide(false);
                  setShowWhatsappWebhookInfo(false);
                }}
              >
                <Text style={styles.quickActionButtonText}>+ WhatsApp Bot</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.quickActionButton, { backgroundColor: '#64748B' }]}
                onPress={() => Alert.alert(
                  'Upgrade Required',
                  'WhatsApp Bot is available on Basic and Pro plans.',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Upgrade', onPress: () => (navigation as any).navigate('SubscriptionPlans') }
                  ]
                )}
              >
                <Text style={styles.quickActionButtonText}>🔒 WhatsApp Bot</Text>
              </TouchableOpacity>
            )
          )}
          {/* Email: Basic/Pro only */}
          {!hasEmailBot && (
            planAllowsEmail ? (
              <TouchableOpacity
                style={[styles.quickActionButton, { backgroundColor: '#ea4335' }]}
                onPress={() => {
                  setShowEmailSimpleForm(true);
                  setShowSimpleForm(false);
                  setShowWhatsappSimpleForm(false);
                  setShowEmailGuide(false);
                }}
              >
                <Text style={styles.quickActionButtonText}>+ Email Bot</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.quickActionButton, { backgroundColor: '#64748B' }]}
                onPress={() => Alert.alert(
                  'Upgrade Required',
                  'Email Bot is available on Basic and Pro plans.',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Upgrade', onPress: () => (navigation as any).navigate('SubscriptionPlans') }
                  ]
                )}
              >
                <Text style={styles.quickActionButtonText}>🔒 Email Bot</Text>
              </TouchableOpacity>
            )
          )}
        </View>
      </View>

      {/* Simple Bot Forms */}
      {showSimpleForm && (
        <View
          style={[
            styles.simpleFormContainer,
            isDarkMode
              ? styles.darkSimpleFormContainer
              : styles.lightSimpleFormContainer,
          ]}
        >
          <View style={styles.simpleFormHeader}>
            <Text
              style={[
                styles.simpleFormTitle,
                isDarkMode ? styles.darkText : styles.lightText,
              ]}
            >
              Create Telegram Bot
            </Text>
            <TouchableOpacity
              style={[
                styles.closeButton,
                isDarkMode ? styles.darkCloseButton : styles.lightCloseButton,
              ]}
              onPress={() => setShowSimpleForm(false)}
            >
              <Text
                style={[
                  styles.closeButtonText,
                  isDarkMode
                    ? styles.darkCloseButtonText
                    : styles.lightCloseButtonText,
                ]}
              >
                ✕
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.guideButton,
              isDarkMode ? styles.darkGuideButton : styles.lightGuideButton,
            ]}
            onPress={() => setShowTelegramGuide(!showTelegramGuide)}
          >
            <Text
              style={[
                styles.guideButtonText,
                isDarkMode
                  ? styles.darkGuideButtonText
                  : styles.lightGuideButtonText,
              ]}
            >
              {showTelegramGuide ? 'Hide Guide' : 'How to Get Credentials?'}
            </Text>
          </TouchableOpacity>

          {showTelegramGuide && (
            <View
              style={[
                styles.guideContainer,
                isDarkMode
                  ? styles.darkGuideContainer
                  : styles.lightGuideContainer,
              ]}
            >
              <Text
                style={[
                  styles.guideTitle,
                  isDarkMode ? styles.darkGuideTitle : styles.lightGuideTitle,
                ]}
              >
                Get Telegram Bot Token (Quick Steps)
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 1: Open Telegram.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 2: Search BotFather.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 3: Tap Start.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 4: Send /newbot.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 5: Enter a bot name.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 6: Enter a bot username (must end with bot).
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 7: Copy the Bot Token BotFather gives you.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 8: Paste the token in our app.
              </Text>
            </View>
          )}

          <TextInput
            style={[
              styles.input,
              isDarkMode ? styles.darkInput : styles.lightInput,
            ]}
            placeholder="Telegram Bot Token"
            placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
            value={simpleFormData.telegramBotToken}
            onChangeText={value =>
              setSimpleFormData({ ...simpleFormData, telegramBotToken: value })
            }
            secureTextEntry
          />
          <TextInput
            style={[
              styles.input,
              isDarkMode ? styles.darkInput : styles.lightInput,
            ]}
            placeholder="Bot Username (@your_bot)"
            placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
            value={simpleFormData.telegramBotUsername}
            onChangeText={value =>
              setSimpleFormData({
                ...simpleFormData,
                telegramBotUsername: value,
              })
            }
          />
          <TouchableOpacity
            style={[
              styles.simpleSubmitButton,
              simpleFormLoading && styles.disabledButton,
            ]}
            onPress={handleSimpleBotSubmit}
            disabled={simpleFormLoading}
          >
            <Text style={styles.simpleSubmitButtonText}>
              {simpleFormLoading ? 'Creating Bot...' : '💾 Create Bot'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {showWhatsappSimpleForm && (
        <View
          style={[
            styles.simpleFormContainer,
            isDarkMode
              ? styles.darkSimpleFormContainer
              : styles.lightSimpleFormContainer,
          ]}
        >
          <View style={styles.simpleFormHeader}>
            <Text
              style={[
                styles.simpleFormTitle,
                isDarkMode ? styles.darkText : styles.lightText,
              ]}
            >
              Create WhatsApp Bot
            </Text>
            <TouchableOpacity
              style={[
                styles.closeButton,
                isDarkMode ? styles.darkCloseButton : styles.lightCloseButton,
              ]}
              onPress={() => setShowWhatsappSimpleForm(false)}
            >
              <Text
                style={[
                  styles.closeButtonText,
                  isDarkMode
                    ? styles.darkCloseButtonText
                    : styles.lightCloseButtonText,
                ]}
              >
                ✕
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.guideButton,
              isDarkMode ? styles.darkGuideButton : styles.lightGuideButton,
            ]}
            onPress={() => setShowWhatsappGuide(!showWhatsappGuide)}
          >
            <Text
              style={[
                styles.guideButtonText,
                isDarkMode
                  ? styles.darkGuideButtonText
                  : styles.lightGuideButtonText,
              ]}
            >
              {showWhatsappGuide ? 'Hide Guide' : 'How to Get Credentials?'}
            </Text>
          </TouchableOpacity>

          {showWhatsappGuide && (
            <View
              style={[
                styles.guideContainer,
                isDarkMode
                  ? styles.darkGuideContainer
                  : styles.lightGuideContainer,
              ]}
            >
              <Text
                style={[
                  styles.guideTitle,
                  isDarkMode ? styles.darkGuideTitle : styles.lightGuideTitle,
                ]}
              >
                Get WhatsApp Token (Quick Steps)
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 1: Go to Meta Developer site (developers.facebook.com).
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 2: Create or select a Meta App.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 3: Add WhatsApp product.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 4: Open WhatsApp Getting Started.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 5: Copy your Permanent Access Token.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 6: Copy your WhatsApp Business Phone Number ID.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 7: Copy your WhatsApp Business Account ID.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 8: Paste token + IDs into our app.
              </Text>

              <Text
                style={[
                  styles.guideTitle,
                  isDarkMode ? styles.darkGuideTitle : styles.lightGuideTitle,
                  { marginTop: 20 },
                ]}
              >
                Connect Webhook (Quick Steps)
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 1: In Meta Developers → WhatsApp Configuration.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 2: Click Edit under Webhook.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 3: Add your Webhook URL (from our app).
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 4: Enter your Verify Token (our app provides this).
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 5: Click Verify & Save.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 6: Enable events related to WhatsApp.
              </Text>
            </View>
          )}

          <TextInput
            style={[
              styles.input,
              isDarkMode ? styles.darkInput : styles.lightInput,
            ]}
            placeholder="WhatsApp Access Token"
            placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
            value={whatsappSimpleFormData.whatsappAccessToken}
            onChangeText={value =>
              setWhatsappSimpleFormData({
                ...whatsappSimpleFormData,
                whatsappAccessToken: value,
              })
            }
            secureTextEntry
          />
          <TextInput
            style={[
              styles.input,
              isDarkMode ? styles.darkInput : styles.lightInput,
            ]}
            placeholder="Phone Number ID"
            placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
            value={whatsappSimpleFormData.whatsappPhoneNumberId}
            onChangeText={value =>
              setWhatsappSimpleFormData({
                ...whatsappSimpleFormData,
                whatsappPhoneNumberId: value,
              })
            }
          />
          <View style={styles.switchContainer}>
            <Text
              style={[
                styles.switchLabel,
                isDarkMode ? styles.darkText : styles.lightText,
              ]}
            >
              Enable Bot
            </Text>
            <Switch
              value={whatsappSimpleFormData.isActive}
              onValueChange={value =>
                setWhatsappSimpleFormData({
                  ...whatsappSimpleFormData,
                  isActive: value,
                })
              }
              trackColor={{ false: '#767577', true: '#25D366' }}
              thumbColor={
                whatsappSimpleFormData.isActive ? '#ffffff' : '#f4f3f4'
              }
            />
          </View>
          <TextInput
            style={[
              styles.input,
              styles.textArea,
              isDarkMode ? styles.darkInput : styles.lightInput,
            ]}
            placeholder="Bot Instructions"
            placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
            value={whatsappSimpleFormData.botInstructions}
            onChangeText={value =>
              setWhatsappSimpleFormData({
                ...whatsappSimpleFormData,
                botInstructions: value,
              })
            }
            multiline
            numberOfLines={3}
          />
          <TouchableOpacity
            style={[
              styles.simpleSubmitButton,
              whatsappSimpleFormLoading && styles.disabledButton,
            ]}
            onPress={handleWhatsappSimpleBotSubmit}
            disabled={whatsappSimpleFormLoading}
          >
            <Text style={styles.simpleSubmitButtonText}>
              {whatsappSimpleFormLoading ? 'Creating Bot...' : '💾 Create Bot'}
            </Text>
          </TouchableOpacity>

          {showWhatsappWebhookInfo && (
            <>
              <Text
                style={[
                  styles.sectionTitle,
                  isDarkMode
                    ? styles.darkSectionTitle
                    : styles.lightSectionTitle,
                ]}
              >
                Webhook Configuration
              </Text>
              <View
                style={[
                  styles.webhookInfo,
                  isDarkMode ? styles.darkWebhookInfo : styles.lightWebhookInfo,
                ]}
              >
                <View style={styles.webhookContent}>
                  <Text
                    style={[
                      styles.webhookLabel,
                      isDarkMode ? styles.darkText : styles.lightText,
                    ]}
                  >
                    Verify Token:
                  </Text>
                  <Text
                    style={[
                      styles.webhookUrl,
                      isDarkMode ? styles.darkText : styles.lightText,
                    ]}
                  >
                    {configs.find(c => c.botType === 'WHATSAPP')
                      ?.whatsappVerifyToken || 'Not set'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.copyButton, { backgroundColor: '#6C5CE7' }]}
                  onPress={() => {
                    const token =
                      configs.find(c => c.botType === 'WHATSAPP')
                        ?.whatsappVerifyToken || '';
                    Clipboard.setString(token);
                    Alert.alert('Copied', 'Verify Token copied to clipboard');
                  }}
                >
                  <Text style={styles.copyButtonText}>Copy</Text>
                </TouchableOpacity>
              </View>
              <View
                style={[
                  styles.webhookInfo,
                  isDarkMode ? styles.darkWebhookInfo : styles.lightWebhookInfo,
                ]}
              >
                <View style={styles.webhookContent}>
                  <Text
                    style={[
                      styles.webhookLabel,
                      isDarkMode ? styles.darkText : styles.lightText,
                    ]}
                  >
                    Verification URL:
                  </Text>
                  <Text
                    style={[
                      styles.webhookUrl,
                      isDarkMode ? styles.darkText : styles.lightText,
                    ]}
                  >
                    {whatsappSimpleFormData.userId
                      ? `https://backend.realyai.io/api/omni-channel/webhook/whatsapp/${whatsappSimpleFormData.userId}`
                      : 'Enter User ID above'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.copyButton, { backgroundColor: '#6C5CE7' }]}
                  onPress={() => {
                    const url = whatsappSimpleFormData.userId
                      ? `https://backend.realyai.io/api/omni-channel/webhook/whatsapp/${whatsappSimpleFormData.userId}`
                      : '';
                    Clipboard.setString(url);
                    Alert.alert(
                      'Copied',
                      'Verification URL copied to clipboard',
                    );
                  }}
                >
                  <Text style={styles.copyButtonText}>Copy</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      )}

      {showEmailSimpleForm && (
        <View
          style={[
            styles.simpleFormContainer,
            isDarkMode
              ? styles.darkSimpleFormContainer
              : styles.lightSimpleFormContainer,
          ]}
        >
          <View style={styles.simpleFormHeader}>
            <Text
              style={[
                styles.simpleFormTitle,
                isDarkMode ? styles.darkText : styles.lightText,
              ]}
            >
              Create Email Bot
            </Text>
            <TouchableOpacity
              style={[
                styles.closeButton,
                isDarkMode ? styles.darkCloseButton : styles.lightCloseButton,
              ]}
              onPress={() => setShowEmailSimpleForm(false)}
            >
              <Text
                style={[
                  styles.closeButtonText,
                  isDarkMode
                    ? styles.darkCloseButtonText
                    : styles.lightCloseButtonText,
                ]}
              >
                ✕
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.guideButton,
              isDarkMode ? styles.darkGuideButton : styles.lightGuideButton,
            ]}
            onPress={() => setShowEmailGuide(!showEmailGuide)}
          >
            <Text
              style={[
                styles.guideButtonText,
                isDarkMode
                  ? styles.darkGuideButtonText
                  : styles.lightGuideButtonText,
              ]}
            >
              {showEmailGuide ? 'Hide Guide' : 'How to Get Credentials?'}
            </Text>
          </TouchableOpacity>

          {showEmailGuide && (
            <View
              style={[
                styles.guideContainer,
                isDarkMode
                  ? styles.darkGuideContainer
                  : styles.lightGuideContainer,
              ]}
            >
              <Text
                style={[
                  styles.guideTitle,
                  isDarkMode ? styles.darkGuideTitle : styles.lightGuideTitle,
                ]}
              >
                Get Gmail App Password (Quick Steps)
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 1: Open your Google Account.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 2: Go to Security.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 3: Turn ON 2-Step Verification.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 4: After enabling, open App Passwords.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 5: Choose Mail + Your Device.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 6: Click Generate.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 7: Copy the App Password.
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                Step 8: Use these in our app:
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                • SMTP Host: smtp.gmail.com
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                • SMTP Port: 465 (SSL) or 587 (TLS)
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                • Email: your Gmail
              </Text>
              <Text
                style={[
                  styles.guideStep,
                  isDarkMode ? styles.darkGuideStep : styles.lightGuideStep,
                ]}
              >
                • Password: the generated App Password
              </Text>
            </View>
          )}

          <TextInput
            style={[
              styles.input,
              isDarkMode ? styles.darkInput : styles.lightInput,
            ]}
            placeholder="Email Address"
            placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
            value={emailSimpleFormData.emailAddress}
            onChangeText={value =>
              setEmailSimpleFormData({
                ...emailSimpleFormData,
                emailAddress: value,
              })
            }
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <TextInput
            style={[
              styles.input,
              isDarkMode ? styles.darkInput : styles.lightInput,
            ]}
            placeholder="App Password"
            placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
            value={emailSimpleFormData.emailPassword}
            onChangeText={value =>
              setEmailSimpleFormData({
                ...emailSimpleFormData,
                emailPassword: value,
              })
            }
            secureTextEntry
          />
          <TextInput
            style={[
              styles.input,
              isDarkMode ? styles.darkInput : styles.lightInput,
            ]}
            placeholder="IMAP Host"
            placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
            value={emailSimpleFormData.emailImapHost}
            onChangeText={value =>
              setEmailSimpleFormData({
                ...emailSimpleFormData,
                emailImapHost: value,
              })
            }
          />
          <TextInput
            style={[
              styles.input,
              isDarkMode ? styles.darkInput : styles.lightInput,
            ]}
            placeholder="SMTP Host"
            placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
            value={emailSimpleFormData.emailSmtpHost}
            onChangeText={value =>
              setEmailSimpleFormData({
                ...emailSimpleFormData,
                emailSmtpHost: value,
              })
            }
          />
          <TouchableOpacity
            style={[
              styles.simpleSubmitButton,
              emailSimpleFormLoading && styles.disabledButton,
            ]}
            onPress={handleEmailSimpleBotSubmit}
            disabled={emailSimpleFormLoading}
          >
            <Text style={styles.simpleSubmitButtonText}>
              {emailSimpleFormLoading ? 'Creating Bot...' : '💾 Create Bot'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Existing Bot Configs List */}
      {configs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text
            style={[
              styles.emptyText,
              isDarkMode ? styles.darkEmptyText : styles.lightEmptyText,
            ]}
          >
            No bot configurations found
          </Text>
          <Text
            style={[
              styles.emptySubtext,
              isDarkMode ? styles.darkEmptySubtext : styles.lightEmptySubtext,
            ]}
          >
            Create your first bot using the buttons above
          </Text>
        </View>
      ) : (
        <View style={styles.configsContainer}>
          {configs.map(config => (
            <BotConfigCard
              key={config.id}
              config={config}
              onUpdate={handleUpdateConfig}
              isDarkMode={isDarkMode}
            />
          ))}
        </View>
      )}
    </ScrollView>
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
    fontSize: 16,
  },
  darkLoadingText: {
    color: '#B0B8D0',
  },
  lightLoadingText: {
    color: '#5C668C',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 24,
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
  darkText: {
    color: '#FFFFFF',
  },
  lightText: {
    color: '#1A1F71',
  },
  subtitle: {
    fontSize: 16,
    marginTop: 8,
  },
  darkSubtitle: {
    color: '#B0B8D0',
  },
  lightSubtitle: {
    color: '#5C668C',
  },
  statsHeader: {
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 24,
  },
  statsHeaderTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 16,
    fontFamily: 'System',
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
    width: '48%', // Changed to 48% for 2 columns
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
  quickActionsContainer: {
    margin: 24,
    borderRadius: 20,
    padding: 16,
    position: 'relative',
  },
  darkQuickActionsContainer: {
    backgroundColor: '#24274A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  lightQuickActionsContainer: {
    backgroundColor: '#FFFFFF',
    borderColor: '#EDF0F7',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  quickActionsTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  quickActionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickActionButton: {
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: 12,
    flex: 1,
    marginHorizontal: 4,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  quickActionButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  simpleFormContainer: {
    margin: 24,
    borderRadius: 20,
    padding: 16,
    position: 'relative',
  },
  darkSimpleFormContainer: {
    backgroundColor: '#24274A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  lightSimpleFormContainer: {
    backgroundColor: '#FFFFFF',
    borderColor: '#EDF0F7',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  simpleFormHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  simpleFormTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  closeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkCloseButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  lightCloseButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: '700',
  },
  darkCloseButtonText: {
    color: '#ef4444',
  },
  lightCloseButtonText: {
    color: '#ef4444',
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  darkInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: 'rgba(255,255,255,0.3)',
    color: '#FFFFFF',
  },
  lightInput: {
    backgroundColor: '#FFFFFF',
    borderColor: '#EDF0F7',
    color: '#1A1F71',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  rowInputs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInput: {
    width: '48%',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  switchLabel: {
    fontSize: 16,
  },
  simpleSubmitButton: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center', // Center content horizontally
    marginBottom: 16, // Increased margin for better spacing
    backgroundColor: '#6C5CE7', // Add a solid background color
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4, // For Android
  },
  darkSimpleSubmitButton: {
    backgroundColor: '#6C5CE7',
  },
  lightSimpleSubmitButton: {
    backgroundColor: '#6C5CE7',
  },
  simpleSubmitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    paddingVertical: 2, // subtle vertical padding on text for tighter control
    paddingHorizontal: 8, // prevents text from touching button edges
  },
  infoBox: {
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  darkInfoBox: {
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  lightInfoBox: {
    backgroundColor: '#F9FAFB',
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    lineHeight: 18,
  },
  webhookInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
  },
  darkWebhookInfo: {
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  lightWebhookInfo: {
    backgroundColor: '#F9FAFB',
  },
  webhookContent: {
    flex: 1,
  },
  webhookLabel: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  webhookUrl: {
    fontSize: 12,
    lineHeight: 16,
  },
  copyButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginLeft: 12,
    alignItems: 'center',
  },
  copyButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    marginBottom: 8,
  },
  darkEmptyText: {
    color: '#FFFFFF',
  },
  lightEmptyText: {
    color: '#1A1F71',
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
  darkEmptySubtext: {
    color: '#B0B8D0',
  },
  lightEmptySubtext: {
    color: '#5C668C',
  },
  configsContainer: {
    padding: 24,
  },
  configCard: {
    borderRadius: 20,
    marginBottom: 16,
    position: 'relative',
  },
  darkConfigCard: {
    backgroundColor: '#24274A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  lightConfigCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#EDF0F7',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  configHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
  },
  darkConfigHeader: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  lightConfigHeader: {
    backgroundColor: '#F9FAFB',
  },
  configHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  botIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  darkBotIcon: {
    color: '#FFFFFF',
  },
  lightBotIcon: {
    color: '#1A1F71',
  },
  botType: {
    fontSize: 18,
    fontWeight: '700',
  },
  darkBotType: {
    color: '#FFFFFF',
  },
  lightBotType: {
    color: '#1A1F71',
  },
  botStatus: {
    fontSize: 14,
  },
  darkBotStatus: {
    color: '#B0B8D0',
  },
  lightBotStatus: {
    color: '#5C668C',
  },
  configHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expandIcon: {
    fontSize: 16,
  },
  darkExpandIcon: {
    color: '#B0B8D0',
  },
  lightExpandIcon: {
    color: '#5C668C',
  },
  configContent: {
    padding: 16,
    paddingTop: 0,
  },
  formSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  darkSectionTitle: {
    color: '#FFFFFF',
  },
  lightSectionTitle: {
    color: '#1A1F71',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
  },
  saveButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  darkSaveButton: {
    backgroundColor: '#10b981',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  lightSaveButton: {
    backgroundColor: '#10b981',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  saveButtonText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  darkSaveButtonText: {
    color: '#FFFFFF',
  },
  lightSaveButtonText: {
    color: '#FFFFFF',
  },
  disabledButton: {
    opacity: 0.6,
  },

  // New Styles for Guides
  guideButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  darkGuideButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  lightGuideButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  guideButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  darkGuideButtonText: {
    color: '#FFFFFF',
  },
  lightGuideButtonText: {
    color: '#1A1F71',
  },
  guideContainer: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  darkGuideContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  lightGuideContainer: {
    backgroundColor: '#F9FAFB',
  },
  guideTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  darkGuideTitle: {
    color: '#FFFFFF',
  },
  lightGuideTitle: {
    color: '#1A1F71',
  },
  guideStep: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  darkGuideStep: {
    color: '#B0B8D0',
  },
  lightGuideStep: {
    color: '#5C668C',
  },

  // New styles for read-only input with copy button
  inputContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  readOnlyInput: {
    paddingRight: 80, // Make room for copy button (wider for "Copy" text)
  },
  lightDeleteButton: {
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    flex: 1,
  },
  darkDeleteButton: {
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    flex: 1,
  },
});

export default BotConfigurationScreen;
