import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
  Dimensions,
  Platform,
  Clipboard,
  LayoutAnimation,
  UIManager,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { apiService } from '../utils/api';
import Svg, { Path, Circle, Line } from 'react-native-svg';

const { width } = Dimensions.get('window');

// SVG Icons
const ShareIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"
      fill={color}
    />
  </Svg>
);

const UserIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"
      fill={color}
    />
  </Svg>
);

interface ReferralData {
  referralCode: string;
  credits: number;
  totalReferrals: number;
  totalEarnings: number;
  recentReferrals: Array<{
    id: string;
    username: string;
    email: string;
    joinedAt: string;
    creditsEarned: number;
    usedAt: string;
  }>;
}


interface SubReferral {
  id: string;
  userId: string;
  username: string;
  email: string;
  companyName: string;
  profileImage?: string;
  joinedAt: string;
}

interface DirectReferral {
  id: string;
  userId: string;
  username: string;
  email: string;
  companyName: string;
  profileImage?: string;
  joinedAt: string;
  creditsEarned: number;
  subReferrals: SubReferral[];
  subReferralCount: number;
}

interface ReferralTreeData {
  referrer: {
    id: string;
    userId: string;
    username: string;
    email: string;
    companyName: string;
    profileImage?: string;
  } | null;
  directReferrals: DirectReferral[];
  totalDirectReferrals: number;
  totalSubReferrals: number;
}

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const ReferralScreen = () => {
  const { isDarkMode } = useTheme();
  const [referralData, setReferralData] = useState<ReferralData | null>(null);
  const [referralTree, setReferralTree] = useState<ReferralTreeData | null>(null);
  const [expandedReferrals, setExpandedReferrals] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadReferralData();
      loadReferralTree();
    }, []),
  );

  const loadReferralData = async () => {
    try {
      const response = await apiService.getOrCreateReferralCode();
      setReferralData(response);
    } catch (error) {
      console.error('Error loading referral data:', error);
      Alert.alert('Error', 'Failed to load referral data');
    } finally {
      setLoading(false);
    }
  };


  const loadReferralTree = async () => {
    try {
      const response = await apiService.getReferralTree();
      setReferralTree(response.data);
    } catch (error) {
      console.error('Error loading referral tree:', error);
    }
  };

  const toggleReferralExpansion = (userId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedReferrals(prev => {
      const newSet = new Set(prev);
      if (newSet.has(userId)) {
        newSet.delete(userId);
      } else {
        newSet.add(userId);
      }
      return newSet;
    });
  };

  const copyReferralCode = () => {
    if (referralData?.referralCode) {
      Clipboard.setString(referralData.referralCode);
      Alert.alert(
        'Copied!',
        `Referral code ${referralData.referralCode} copied to clipboard`,
      );
    }
  };

  const shareReferralCode = async () => {
    if (!referralData?.referralCode) return;

    try {
      const response = await apiService.shareReferralCode('any');
      const { shareText, shareUrl } = response;

      try {
        await Share.share({
          message: `${shareText}\n\n${shareUrl}`,
        });
      } catch (error) {
        console.error('Error sharing:', error);
      }
    } catch (error) {
      console.error('Error generating share content:', error);
      Alert.alert('Error', 'Failed to generate share content');
    }
  };









  const renderReferralStats = () => {
    if (!referralData) return null;

    return (
      <View style={styles.statsContainer}>
        {/* Primary Stat: Total Network */}
        <View
          style={[
            styles.primaryStatCard,
            {
              backgroundColor: isDarkMode ? '#312E81' : '#E0E7FF',
              borderColor: isDarkMode ? '#4338CA' : '#C7D2FE',
            },
          ]}
        >
          <View style={styles.statIconContainer}>
            <UserIcon color={isDarkMode ? '#A5B4FC' : '#4F46E5'} size={24} />
          </View>
          <View style={styles.statInfo}>
            <Text
              style={[styles.primaryStatValue, { color: isDarkMode ? '#FFFFFF' : '#1E1B4B' }]}
            >
              {referralData.totalReferrals}
            </Text>
            <Text
              style={[styles.primaryStatLabel, { color: isDarkMode ? '#C7D2FE' : '#4338CA' }]}
            >
              Total Network Members
            </Text>
          </View>
        </View>

        <View style={styles.secondaryStatsRow}>
          {/* Direct Referrals */}
          <View
            style={[
              styles.secondaryStatCard,
              {
                backgroundColor: isDarkMode ? '#064E3B' : '#ECFDF5',
                borderColor: isDarkMode ? '#059669' : '#A7F3D0',
              },
            ]}
          >
            <Text
              style={[styles.secondaryStatValue, { color: isDarkMode ? '#FFFFFF' : '#064E3B' }]}
            >
              {referralTree?.totalDirectReferrals ?? '--'}
            </Text>
            <Text
              style={[styles.secondaryStatLabel, { color: isDarkMode ? '#A7F3D0' : '#059669' }]}
            >
              Direct
            </Text>
          </View>

          {/* By Referrals */}
          <View
            style={[
              styles.secondaryStatCard,
              {
                backgroundColor: isDarkMode ? '#1E3A8A' : '#EFF6FF',
                borderColor: isDarkMode ? '#2563EB' : '#BFDBFE',
              },
            ]}
          >
            <Text
              style={[styles.secondaryStatValue, { color: isDarkMode ? '#FFFFFF' : '#1E3A8A' }]}
            >
              {referralTree?.totalSubReferrals ?? '--'}
            </Text>
            <Text
              style={[styles.secondaryStatLabel, { color: isDarkMode ? '#BFDBFE' : '#2563EB' }]}
            >
              By Referrals
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderReferralTree = () => {
    if (!referralTree) {
      return (
        <View
          style={[
            styles.emptyStateContainer,
            {
              backgroundColor: isDarkMode ? '#2C2F5A' : '#FFFFFF',
              borderRadius: 20,
            },
          ]}
        >
          <Text
            style={[
              styles.emptyStateText,
              { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
            ]}
          >
            Loading referral network...
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.referralTreeContainer}>
        {/* Referrer Section - Premium Design */}
        <View
          style={[
            styles.referrerSection,
            {
              backgroundColor: isDarkMode ? '#1E1B4B' : '#F5F3FF',
              borderColor: isDarkMode ? '#4338CA' : '#C4B5FD',
            },
          ]}
        >
          <View style={styles.referrerHeader}>
            <View style={[styles.levelBadge, { backgroundColor: '#6C5CE7' }]}>
              <Text style={styles.levelBadgeText}>ORIGIN</Text>
            </View>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
              ]}
            >
              {referralTree.referrer ? 'Referred By' : 'Your Journey'}
            </Text>
          </View>
          
          {referralTree.referrer ? (
            <View style={styles.referrerCard}>
              <View style={[styles.nodeAvatar, { borderColor: '#6C5CE7' }]}>
                <UserIcon color={isDarkMode ? '#A5B4FC' : '#6C5CE7'} size={24} />
              </View>
              <View style={styles.nodeMainInfo}>
                <Text
                  style={[
                    styles.nodeName,
                    { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                  ]}
                >
                  {referralTree.referrer.username}
                </Text>
                <Text
                  style={[
                    styles.nodeSubtext,
                    { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                  ]}
                >
                  {referralTree.referrer.companyName}
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.directSignupCard}>
              <Text
                style={[
                  styles.directSignupText,
                  { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
                ]}
              >
                Sparking your journey directly ✨
              </Text>
            </View>
          )}
        </View>

        {/* Network Diagram */}
        {referralTree.directReferrals.length > 0 ? (
          <View style={styles.networkDiagram}>
            <View style={styles.diagramHeader}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
                ]}
              >
                Network Cascade
              </Text>
              <View style={styles.networkStats}>
                <View style={styles.networkStatItem}>
                  <View style={[styles.statDot, { backgroundColor: '#6C5CE7' }]} />
                  <Text style={[styles.networkStatText, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}>
                    L1: {referralTree.totalDirectReferrals}
                  </Text>
                </View>
                <View style={styles.networkStatItem}>
                  <View style={[styles.statDot, { backgroundColor: '#10B981' }]} />
                  <Text style={[styles.networkStatText, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}>
                    L2: {referralTree.totalSubReferrals}
                  </Text>
                </View>
              </View>
            </View>

            {referralTree.directReferrals.map((referral, index) => (
              <View key={referral.id} style={styles.cascadeNodeContainer}>
                {/* L1 Node */}
                <TouchableOpacity
                  style={[
                    styles.l1NodeCard,
                    {
                      backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
                      borderColor: isDarkMode ? '#4A4E7A' : '#E2E8F0',
                    },
                  ]}
                  onPress={() => toggleReferralExpansion(referral.userId)}
                  activeOpacity={0.7}
                >
                  <View style={styles.l1NodeLayout}>
                    <View style={[styles.nodeAvatar, { borderColor: '#6C5CE7', width: 44, height: 44 }]}>
                      <UserIcon color="#6C5CE7" size={24} />
                    </View>
                    <View style={styles.nodeMainInfo}>
                      <Text style={[styles.nodeName, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}>
                        {referral.username}
                      </Text>
                      <Text style={[styles.nodeSubtext, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}>
                        {referral.email}
                      </Text>
                    </View>
                    <View style={styles.nodeActions}>
                      {referral.subReferralCount > 0 && (
                        <View style={[styles.subCountBadge, { backgroundColor: '#6C5CE7' + '15' }]}>
                          <Text style={[styles.subCountText, { color: '#6C5CE7' }]}>
                            {expandedReferrals.has(referral.userId) ? '▼' : '▶'} {referral.subReferralCount}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>

                {/* SVG Connections & L2 Nodes */}
                {expandedReferrals.has(referral.userId) && referral.subReferrals.length > 0 && (
                  <View style={styles.l2CascadeContainer}>
                    <View style={styles.svgConnectorContainer}>
                      <Svg height={referral.subReferrals.length * 60} width="40">
                        {/* Main Vertical Spine */}
                        <Line
                          x1="20"
                          y1="0"
                          x2="20"
                          y2={referral.subReferrals.length * 60 - 30}
                          stroke={isDarkMode ? '#4A4E7A' : '#E2E8F0'}
                          strokeWidth="2"
                        />
                        {referral.subReferrals.map((_, idx) => (
                          <Path
                            key={idx}
                            d={`M 20 ${idx * 60 + 30} L 40 ${idx * 60 + 30}`}
                            stroke={isDarkMode ? '#4A4E7A' : '#E2E8F0'}
                            strokeWidth="2"
                            fill="none"
                          />
                        ))}
                      </Svg>
                    </View>
                    <View style={styles.l2NodesList}>
                      {referral.subReferrals.map((subRef) => (
                        <View
                          key={subRef.id}
                          style={[
                            styles.l2NodeCard,
                            {
                              backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF',
                              borderColor: isDarkMode ? '#4A4E7A' : '#E2E8F0',
                            },
                          ]}
                        >
                          <View style={[styles.nodeAvatarSmall, { borderColor: '#10B981' }]}>
                            <UserIcon color="#10B981" size={16} />
                          </View>
                          <View style={styles.nodeMainInfo}>
                            <Text style={[styles.nodeNameSmall, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}>
                              {subRef.username}
                            </Text>
                            <Text style={[styles.nodeSubtextSmall, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}>
                              {subRef.email}
                            </Text>
                          </View>
                          <View style={styles.level2Tag}>
                            <Text style={styles.level2TagText}>L2</Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            ))}
          </View>
        ) : (
          <View
            style={[
              styles.emptyStateContainer,
              {
                backgroundColor: isDarkMode ? '#2C2F5A' : '#FFFFFF',
                borderRadius: 20,
              },
            ]}
          >
            <Text
              style={[
                styles.emptyStateText,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              No network members yet. Share your code to build your tree!
            </Text>
          </View>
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
        <Text
          style={[
            styles.loadingText,
            { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
          ]}
        >
          Loading referral data...
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF' },
      ]}
    >
      {/* Header */}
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
          Refer & Earn
        </Text>
        <Text
          style={[
            styles.headerSubtitle,
            { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
          ]}
        >
          Invite friends and earn rewards
        </Text>
      </View>

      {/* Referral Code Section */}
      <View
        style={[
          styles.referralCodeSection,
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
            styles.referralCodeLabel,
            { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
          ]}
        >
          Your Referral Code
        </Text>
        <View
          style={[
            styles.referralCodeContainer,
            {
              backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF',
              borderRadius: 16,
            },
          ]}
        >
          <Text
            style={[
              styles.referralCode,
              { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
            ]}
          >
            {referralData?.referralCode || 'No referral code available'}
          </Text>
          <TouchableOpacity
            style={[
              styles.copyButton,
              {
                backgroundColor: referralData?.referralCode ? '#6C5CE7' : '#64748B',
              }
            ]}
            onPress={copyReferralCode}
            disabled={!referralData?.referralCode}
          >
            <Text style={styles.copyButtonText}>Copy</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Statistics */}
        {renderReferralStats()}

        {/* Share Options - Now prominent */}
        <View
          style={[
            styles.shareSection,
            { 
              backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
              borderRadius: 20,
            },
          ]}
        >
          <Text
            style={[
              styles.shareSectionTitle,
              { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
            ]}
          >
            Spread the Word
          </Text>
          <TouchableOpacity
            style={[styles.premiumShareButton, { backgroundColor: '#6C5CE7' }]}
            onPress={shareReferralCode}
          >
            <ShareIcon color="#FFFFFF" size={24} />
            <Text style={styles.premiumShareButtonText}>
              Share Referral Link
            </Text>
          </TouchableOpacity>
        </View>

        {/* Referral Tree & Network */}
        {renderReferralTree()}

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </View>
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
    fontSize: 16,
    fontFamily: 'System',
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    padding: 24,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 8,
    fontFamily: 'System',
  },
  headerSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    fontFamily: 'System',
  },
  referralCodeSection: {
    margin: 16,
    padding: 24,
    borderWidth: 1,
  },
  referralCodeLabel: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
    textAlign: 'center',
    fontFamily: 'System',
  },
  referralCodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  referralCode: {
    flex: 1,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1.5,
    fontFamily: 'System',
  },
  copyButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginLeft: 12,
    alignItems: 'center',
  },
  copyButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    fontFamily: 'System',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 20,
    gap: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  content: {
    flex: 1,
  },
  statsContainer: {
    paddingHorizontal: 16,
    marginBottom: 24,
    gap: 12,
  },
  primaryStatCard: {
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  statIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statInfo: {
    flex: 1,
  },
  primaryStatValue: {
    fontSize: 32,
    fontWeight: '900',
    fontFamily: 'System',
    lineHeight: 38,
  },
  primaryStatLabel: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'System',
    marginTop: 2,
  },
  secondaryStatsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  secondaryStatCard: {
    flex: 1,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryStatValue: {
    fontSize: 24,
    fontWeight: '800',
    fontFamily: 'System',
    marginBottom: 4,
  },
  secondaryStatLabel: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: 'System',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emptyStateContainer: {
    margin: 16,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
  },
  emptyStateText: {
    fontSize: 16,
    textAlign: 'center',
    fontFamily: 'System',
  },
  referralsList: {
    paddingHorizontal: 16,
  },
  referralItem: {
    padding: 20,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
  },
  referralInfo: {
    flex: 1,
  },
  referralName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
    fontFamily: 'System',
  },
  referralEmail: {
    fontSize: 14,
    marginBottom: 4,
    fontFamily: 'System',
  },
  referralDate: {
    fontSize: 12,
    fontFamily: 'System',
  },
  creditsContainer: {
    alignItems: 'flex-end',
  },
  creditsEarned: {
    fontSize: 18,
    fontWeight: '800',
    color: '#10B981',
    fontFamily: 'System',
  },
  creditsLabel: {
    fontSize: 12,
    fontFamily: 'System',
  },
  shareSection: {
    margin: 16,
    padding: 24,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  shareSectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 20,
    textAlign: 'center',
    fontFamily: 'System',
  },
  premiumShareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    gap: 12,
  },
  premiumShareButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  bottomSpacing: {
    height: 30,
  },
  // Referral Tree Styles
  referralTreeContainer: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  referrerSection: {
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    marginBottom: 24,
  },
  referrerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  levelBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  levelBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    fontFamily: 'System',
  },
  referrerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 12,
    borderRadius: 16,
  },
  nodeAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  nodeMainInfo: {
    flex: 1,
  },
  nodeName: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  nodeSubtext: {
    fontSize: 13,
    fontFamily: 'System',
    marginTop: 2,
  },
  directSignupCard: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  directSignupText: {
    fontSize: 15,
    fontFamily: 'System',
    fontStyle: 'italic',
  },
  networkDiagram: {
    marginTop: 8,
  },
  diagramHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  networkStats: {
    flexDirection: 'row',
    gap: 12,
  },
  networkStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  networkStatText: {
    fontSize: 11,
    fontWeight: '700',
  },
  cascadeNodeContainer: {
    marginBottom: 12,
  },
  l1NodeCard: {
    padding: 12,
    borderRadius: 20,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  l1NodeLayout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nodeActions: {
    alignItems: 'flex-end',
  },
  subCountBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  subCountText: {
    fontSize: 12,
    fontWeight: '800',
  },
  l2CascadeContainer: {
    flexDirection: 'row',
  },
  svgConnectorContainer: {
    width: 40,
  },
  l2NodesList: {
    flex: 1,
  },
  l2NodeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
    height: 50,
    marginTop: 10,
  },
  nodeAvatarSmall: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  nodeNameSmall: {
    fontSize: 14,
    fontWeight: '700',
  },
  nodeSubtextSmall: {
    fontSize: 11,
    marginTop: 1,
  },
  level2Tag: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  level2TagText: {
    color: '#10B981',
    fontSize: 9,
    fontWeight: '900',
  },
});

export default ReferralScreen;
