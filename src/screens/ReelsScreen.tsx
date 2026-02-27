import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  Alert,
  ActivityIndicator,
  Share,
  TextInput,
  ScrollView,
  Modal,
  Platform,
  TouchableWithoutFeedback,
  Dimensions,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useSubscription } from '../context/SubscriptionContext';
import { useAuth } from '../auth/AuthContext';
import { apiService, VideoReel } from '../utils/api';
import { launchImageLibrary } from 'react-native-image-picker';
import auth from '@react-native-firebase/auth';
import Video from 'react-native-video';
import RNFS from 'react-native-fs';
import RNShare from 'react-native-share';
import Trash from '../components/icons/Trash';
import PlayIcon from '../components/icons/PlayIcon';
import PauseIcon from '../components/icons/PauseIcon';
import ShareIcon from '../components/icons/ShareIcon';

function base64Encode(str: string): string {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
  let output = '';
  for (let i = 0; i < str.length;) {
    const chr1 = str.charCodeAt(i++);
    const chr2 = str.charCodeAt(i++);
    const chr3 = str.charCodeAt(i++);
    const enc1 = chr1 >> 2;
    const enc2 = ((chr1 & 3) << 4) | (chr2 >> 4);
    let enc3 = ((chr2 & 15) << 2) | (chr3 >> 6);
    let enc4 = chr3 & 63;
    if (isNaN(chr2)) {
      enc3 = enc4 = 64;
    } else if (isNaN(chr3)) {
      enc4 = 64;
    }
    output +=
      chars.charAt(enc1) +
      chars.charAt(enc2) +
      chars.charAt(enc3) +
      chars.charAt(enc4);
  }
  return output;
}

const prepareVideoSource = (videoReel: VideoReel) => {
  if (videoReel.videoUrl) {
    return { uri: videoReel.videoUrl };
  }
  if (videoReel.videoData) {
    // Normalize videoData by removing any existing data URL prefix
    const base64Data = videoReel.videoData.replace(
      /^data:video\/mp4;base64,/,
      '',
    );
    return { uri: `data:video/mp4;base64,${base64Data}` };
  }
  return {
    uri: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  };
};

const VideoModal = ({
  visible,
  videoReel,
  onClose,
}: {
  visible: boolean;
  videoReel: VideoReel | null;
  onClose: () => void;
}) => {
  const videoRef = useRef<any>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);

  const handleVideoError = (error: any) => {
    console.error('Video playback error:', error);
    if (videoReel) {
      console.error('Video source:', prepareVideoSource(videoReel));
    }
    Alert.alert(
      'Playback Error',
      `Unable to play video: ${error?.error?.localizedDescription || error?.message || 'Unknown error'
      }. Please try again.`,
    );
  };

  const handleVideoEnd = () => {
    setIsPlaying(false);
    setHasEnded(true);
  };

  const handleBuffer = ({ isBuffering }: { isBuffering: boolean }) => {
    setBuffering(isBuffering);
  };

  const handleLoad = () => {
    setIsPlaying(true);
  };

  useEffect(() => {
    if (visible && videoReel) {
      setIsPlaying(true);
      setHasEnded(false);
    } else {
      setIsPlaying(false);
      setHasEnded(false);
    }
  }, [visible, videoReel]);

  if (!videoReel) return null;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
      supportedOrientations={['portrait', 'landscape']}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle} numberOfLines={1}>
              {videoReel.prompt}
            </Text>
            <TouchableOpacity style={styles.modalCloseButton} onPress={onClose}>
              <Text style={styles.modalCloseText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.customControls}>
            <TouchableOpacity
              style={[
                styles.controlButton,
                (!isPlaying || hasEnded) && styles.controlButtonActive,
              ]}
              onPress={() => {
                if (hasEnded) {
                  videoRef.current?.seek(0);
                  setHasEnded(false);
                  setIsPlaying(true);
                } else {
                  setIsPlaying(!isPlaying);
                }
              }}
            >
              <Text style={styles.controlButtonText}>
                {hasEnded ? '🔄 Play Again' : isPlaying ? '⏸️ Pause' : '▶️ Play'}
              </Text>
            </TouchableOpacity>
          </View>

          {videoReel.videoData || videoReel.videoUrl ? (
            <View style={styles.modalVideoWrapper}>
              <Video
                ref={videoRef}
                source={prepareVideoSource(videoReel)}
                style={styles.modalVideoPlayer}
                controls={false}
                paused={!isPlaying}
                onError={handleVideoError}
                onEnd={handleVideoEnd}
                onLoad={handleLoad}
                onBuffer={handleBuffer}
                resizeMode="contain"
                playInBackground={false}
                playWhenInactive={false}
                ignoreSilentSwitch="ignore"
                volume={1.0}
                rate={1.0}
              />
              {buffering && (
                <View style={styles.bufferingOverlay}>
                  <ActivityIndicator size="large" color="#ffffff" />
                </View>
              )}
            </View>
          ) : (
            <View style={styles.modalVideoPlayer}>
              <Text style={styles.noVideoText}>No video data available</Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const VideoReelCard = ({
  videoReel,
  onDelete,
  viewportHeight,
}: {
  videoReel: VideoReel;
  onDelete: (id: string) => void;
  viewportHeight: number;
}) => {
  const { isDarkMode } = useTheme();
  const videoRef = useRef<any>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showPlayIcon, setShowPlayIcon] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);

  const handleShare = async () => {
    if (isSharing) return;

    setIsSharing(true);
    try {
      if (videoReel.videoUrl) {
        const fileName = `video_reel_${Date.now()}.mp4`;
        const localFilePath = `${RNFS.CachesDirectoryPath}/${fileName}`;

        const response = await fetch(videoReel.videoUrl);
        if (!response.ok) {
          throw new Error(`Download failed: ${response.status}`);
        }
        const arrayBuffer = await response.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);

        let binaryString = '';
        const chunkSize = 8192;
        for (let i = 0; i < uint8Array.length; i += chunkSize) {
          const chunk = uint8Array.slice(i, i + chunkSize);
          binaryString += String.fromCharCode.apply(null, Array.from(chunk));
        }

        const base64 = base64Encode(binaryString);
        await RNFS.writeFile(localFilePath, base64, 'base64');

        const shareOptions = {
          title: 'Share Video',
          url: `file://${localFilePath}`,
          type: 'video/mp4',
          failOnCancel: false,
        };

        await RNShare.open(shareOptions);

        setTimeout(() => {
          RNFS.unlink(localFilePath).catch(() => { });
        }, 5000);
      } else if (videoReel.videoData) {
        const fileName = `video_reel_${Date.now()}.mp4`;
        const localFilePath = `${RNFS.CachesDirectoryPath}/${fileName}`;

        const base64Data = videoReel.videoData.replace(
          'data:video/mp4;base64,',
          '',
        );
        await RNFS.writeFile(localFilePath, base64Data, 'base64');

        const shareOptions = {
          title: 'Share Video',
          url: `file://${localFilePath}`,
          type: 'video/mp4',
          failOnCancel: false,
        };

        await RNShare.open(shareOptions);

        setTimeout(() => {
          RNFS.unlink(localFilePath).catch(() => { });
        }, 5000);
      } else {
        await Share.share({
          message: '',
        });
      }
    } catch (error) {
      console.error('Error sharing:', error);
      Alert.alert(
        'Share Error',
        'Unable to share the video. Please try again.',
      );
    } finally {
      setIsSharing(false);
    }
  };

  const handleVideoTap = () => {
    if (videoReel.status === 'COMPLETED' && (videoReel.videoData || videoReel.videoUrl)) {
      const newPlayState = !isPlaying;
      console.log('[VideoReelCard] Tap detected:', {
        currentState: isPlaying ? 'playing' : 'paused',
        newState: newPlayState ? 'playing' : 'paused',
        videoId: videoReel.id,
        hasVideoData: !!videoReel.videoData,
        hasVideoUrl: !!videoReel.videoUrl,
      });
      
      setIsPlaying(newPlayState);
      setShowPlayIcon(true);
      
      // Log play/pause action
      if (newPlayState) {
        console.log('[VideoReelCard] Starting playback...');
      } else {
        console.log('[VideoReelCard] Pausing playback');
      }
      
      // Show icon for longer to give better feedback
      setTimeout(() => {
        setShowPlayIcon(false);
      }, 1200);
    }
  };

  const handleCaptionTap = () => {
    setShowFullDescription(!showFullDescription);
  };

  const handleVideoLoad = () => {
    console.log('[VideoReelCard] Video loaded successfully', videoReel.id);
  };

  return (
    <View
      style={[
        styles.fullScreenVideoCard,
        { height: viewportHeight },
        isDarkMode ? styles.darkReelCard : styles.lightReelCard,
      ]}
    >
      {videoReel.status === 'COMPLETED' &&
        (videoReel.videoData || videoReel.videoUrl) ? (
        <View style={styles.videoContainer}>
          {/* Video Layer */}
          <View style={styles.videoReelCardVideoWrapper}>
            <Video
              ref={videoRef}
              source={prepareVideoSource(videoReel)}
              style={styles.fullScreenVideo}
              paused={!isPlaying}
              resizeMode="cover"
              muted={false}
              repeat={true}
              playInBackground={false}
              playWhenInactive={false}
              onLoad={handleVideoLoad}
            />
          </View>

          {/* Transparent Tap Layer - Captures all taps */}
          <TouchableWithoutFeedback onPress={handleVideoTap}>
            <View style={styles.tapLayer} />
          </TouchableWithoutFeedback>

          {/* Top Gradient Overlay */}
          <View style={styles.topGradient} pointerEvents="none" />

          {/* Bottom Gradient Overlay */}
          <View style={styles.bottomGradient} pointerEvents="none" />

          {/* Play/Pause Icon Overlay - Shows briefly when tapped */}
          {showPlayIcon && (
            <View style={styles.playPauseOverlay} pointerEvents="none">
              {isPlaying ? (
                <View style={styles.iconCircle}>
                  <PauseIcon width={50} height={50} color="#FFFFFF" />
                </View>
              ) : (
                <View style={styles.iconCircle}>
                  <PlayIcon width={50} height={50} color="#FFFFFF" />
                </View>
              )}
            </View>
          )}

          {/* Right Side: Vertical Icon Stack */}
          <View style={styles.rightIconStack} pointerEvents="box-none">
            {/* Share Button */}
            <TouchableOpacity
              style={styles.actionIconButton}
              onPress={handleShare}
              disabled={isSharing}
              activeOpacity={0.7}
            >
              {isSharing ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <ShareIcon width={24} height={24} color="#FFFFFF" />
              )}
            </TouchableOpacity>

            {/* Delete Button */}
            <TouchableOpacity
              style={styles.actionIconButton}
              onPress={() => onDelete(videoReel.id)}
              activeOpacity={0.7}
            >
              <Trash width={24} height={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Bottom Left: Caption/Prompt - Tappable to expand */}
          <TouchableOpacity 
            style={styles.bottomLeftCaption} 
            onPress={handleCaptionTap}
            activeOpacity={0.9}
          >
            <Text 
              style={styles.captionText} 
              numberOfLines={showFullDescription ? undefined : 2}
            >
              {videoReel.prompt}
            </Text>
            <Text style={styles.captionSubtext}>
              {showFullDescription ? 'Tap to collapse' : 'Tap for more details'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : videoReel.status === 'PROCESSING' || videoReel.status === 'PENDING' ? (
        <View style={styles.processingOverlay}>
          <ActivityIndicator size="large" color="#6C5CE7" />
          <Text style={styles.processingText}>Generating video...</Text>
        </View>
      ) : (
        <View style={styles.failedOverlay}>
          <Text style={styles.failedText}>❌</Text>
          <Text style={styles.failedLabel}>Failed to generate</Text>
        </View>
      )}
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

const UploadForm = ({
  showUploadForm,
  setShowUploadForm,
  selectedImages,
  setSelectedImages,
  uploadPrompt,
  setUploadPrompt,
  uploading,
  handleUpload,
  maxImages,
  selectedDuration,
  setSelectedDuration,
  isProPlan,
}: {
  showUploadForm: boolean;
  setShowUploadForm: (show: boolean) => void;
  selectedImages: any[];
  setSelectedImages: (images: any[]) => void;
  uploadPrompt: string;
  setUploadPrompt: (prompt: string) => void;
  uploading: boolean;
  handleUpload: () => void;
  maxImages: number;
  selectedDuration: 8 | 15;
  setSelectedDuration: (duration: 8 | 15) => void;
  isProPlan: boolean;
}) => {
  const { isDarkMode } = useTheme();

  const handleImageSelect = (step: number) => {
    const options = {
      mediaType: 'photo' as const,
      includeBase64: true,
      maxHeight: 1200,
      maxWidth: 1600,
      selectionLimit: 1,
    };

    launchImageLibrary(options, response => {
      if (response.didCancel) {
        return;
      }

      if (response.errorMessage) {
        Alert.alert('Error', 'Failed to select image');
        return;
      }

      if (response.assets && response.assets.length > 0) {
        const asset = response.assets[0];
        if (asset.base64 && asset.type) {
          const imageData = `data:${asset.type};base64,${asset.base64}`;
          const newImages = [...selectedImages];
          newImages[step - 1] = { uri: asset.uri, data: imageData };
          setSelectedImages(newImages);
        }
      }
    });
  };

  if (!showUploadForm) return null;

  return (
    <View style={styles.uploadForm}>
      <ScrollView
        style={styles.uploadScrollView}
        contentContainerStyle={styles.uploadScrollContent}
        showsVerticalScrollIndicator={true}
      >
        <Text
          style={[
            styles.uploadTitle,
            isDarkMode ? styles.darkText : styles.lightText,
          ]}
        >
          Create Video Reel
        </Text>

        <View style={styles.promptInput}>
          <Text
            style={[
              styles.inputLabel,
              isDarkMode ? styles.darkText : styles.lightText,
            ]}
          >
            Video Prompt *
          </Text>
          <TextInput
            style={[
              styles.textInput,
              isDarkMode ? styles.darkTextInput : styles.lightTextInput,
            ]}
            value={uploadPrompt}
            onChangeText={setUploadPrompt}
            placeholder="Describe the video you want to create..."
            placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
            multiline
            numberOfLines={3}
            selectionColor="#6C5CE7"
          />
        </View>

        <View style={styles.imageUploadSection}>
          <Text
            style={[
              styles.sectionTitle,
              isDarkMode ? styles.darkText : styles.lightText,
            ]}
          >
            Select 2 Images *
          </Text>

          {Array.from({ length: maxImages }, (_, index) => index + 1).map(
            step => (
              <View key={step} style={styles.imageStep}>
                <Text
                  style={[
                    styles.stepLabel,
                    isDarkMode ? styles.darkStepLabel : styles.lightStepLabel,
                  ]}
                >
                  Image {step} *
                </Text>
                <TouchableOpacity
                  style={[
                    styles.imageSelectButton,
                    selectedImages[step - 1] && styles.imageSelected,
                    isDarkMode
                      ? styles.darkImageSelect
                      : styles.lightImageSelect,
                  ]}
                  onPress={() => handleImageSelect(step)}
                >
                  {selectedImages[step - 1] && selectedImages[step - 1].uri ? (
                    <Image
                      key={selectedImages[step - 1].uri}
                      source={{ uri: selectedImages[step - 1].uri }}
                      style={styles.selectedImage}
                    />
                  ) : (
                    <Text
                      style={[
                        styles.selectImageText,
                        isDarkMode
                          ? styles.darkSelectText
                          : styles.lightSelectText,
                      ]}
                    >
                      🏠 Select Image
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            ),
          )}
        </View>
      </ScrollView>

      <View style={styles.uploadActions}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => {
            setShowUploadForm(false);
            setSelectedImages([]);
            setUploadPrompt('');
          }}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.uploadButton,
            uploading && styles.uploadButtonDisabled,
          ]}
          onPress={handleUpload}
          disabled={
            uploading || selectedImages.length < maxImages || !uploadPrompt.trim()
          }
        >
          <Text style={styles.uploadButtonText}>
            {uploading ? 'Creating...' : 'Create Video Reel'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const ReelsScreen = () => {
  const navigation = useNavigation();
  const { isDarkMode } = useTheme();
  const { subscription, isLoading: isSubscriptionLoading } = useSubscription();
  const [videoReels, setVideoReels] = useState<VideoReel[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedImages, setSelectedImages] = useState<any[]>([]);
  const [uploadPrompt, setUploadPrompt] = useState('');
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedVideoReel, setSelectedVideoReel] = useState<VideoReel | null>(
    null,
  );
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const [selectedDuration, setSelectedDuration] = useState<8 | 15>(8);
  
  // Calculate video height (viewport minus header, stats, tab bar, and padding)
  // Reduced to fit better on all mobile devices
  const [videoHeight] = useState(
    Dimensions.get('window').height - 360
  );
  const [usageData, setUsageData] = useState<any>(null);
  const [lastAlertedReelId, setLastAlertedReelId] = useState<string | null>(null);

  // Detect failed generation and alert user
  useEffect(() => {
    if (videoReels.length > 0) {
      const lastReel = videoReels[0];
      if (lastReel.status === 'FAILED' && lastReel.id !== lastAlertedReelId) {
        setLastAlertedReelId(lastReel.id);
        Alert.alert(
          'Video Generation Failed',
          'Your last video could not be generated. Please try again with a different prompt or images.',
          [{ text: 'OK' }]
        );
      }
    }
  }, [videoReels, lastAlertedReelId]);

  // Determine user plan - check subscription context properly
  const currentPlan = subscription?.subscriptionPlan?.name || 'Free';
  const isExpiredPlan = subscription?.status === 'EXPIRED';
  
  // Make checks more robust (case-insensitive and handles "Plan" suffix)
  const planNameLower = currentPlan.toLowerCase();
  const isFreePlan = !subscription || planNameLower.includes('free') || isExpiredPlan;
  const isBasicPlan = planNameLower.includes('basic') && !isExpiredPlan;
  const isProPlan = planNameLower.includes('pro') && !isExpiredPlan;

  // Guest users see a login prompt; free/expired users see upgrade prompt
  const { isGuest } = useAuth();
  // Only non-free, non-expired, non-guest users can create
  // CRITICAL: Also don't allow creating if subscription is still loading to avoid flicker
  const canCreateReels = !isFreePlan && !isGuest && !isSubscriptionLoading;

  const loadVideoReels = useCallback(async () => {
    try {
      const [reelsResponse, usageResponse] = await Promise.all([
        apiService.getUserVideoReels({
          page: 1,
          limit: 20,
        }),
        apiService.getSubscriptionUsage().catch(err => {
          console.warn('Failed to fetch usage data:', err);
          return null;
        })
      ]);

      setVideoReels(reelsResponse.videoReels);
      if (usageResponse) {
        setUsageData(usageResponse);
      }
    } catch (error) {
      console.error('Error loading video reels:', error);
      Alert.alert('Error', 'Failed to load video reels');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleCreatePress = async () => {
    // Guest user: prompt to sign up via Onboarding
    if (isGuest) {
      Alert.alert(
        'Sign Up Required',
        'Please create an account to start making video reels.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign Up', onPress: () => navigation.navigate('Onboarding' as never) },
        ]
      );
      return;
    }

    // Free / expired user: prompt to upgrade
    if (isFreePlan) {
      Alert.alert(
        isExpiredPlan ? 'Subscription Expired' : 'Upgrade Required',
        isExpiredPlan
          ? `Your ${currentPlan} subscription has expired. Renew to continue creating video reels.`
          : 'Video Reels are available on Basic and Pro plans. Upgrade to create stunning AI video content.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: isExpiredPlan ? 'Renew' : 'Upgrade',
            onPress: () => navigation.navigate('SubscriptionPlans' as never),
          },
        ]
      );
      return;
    }

    setLoading(true);
    try {
      const usage = await apiService.getSubscriptionUsage();
      setUsageData(usage);
      const videoUsage = usage.usage.videoReels;
      const currentPlanName = usage.subscription.subscriptionPlan.name;

      if (videoUsage.used >= videoUsage.limit) {
        Alert.alert(
          'Video Reel Limit Reached',
          `You've used ${videoUsage.used}/${videoUsage.limit} video reels on the ${currentPlanName} plan.`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Upgrade',
              onPress: () => navigation.navigate('SubscriptionPlans' as never),
            },
          ]
        );
        return;
      }

      // Show upload form
      setSelectedDuration(8);
      setSelectedImages([]);
      setShowUploadForm(true);
    } catch (error) {
      console.error('Error checking usage limit:', error);
      setSelectedDuration(8);
      setSelectedImages([]);
      setShowUploadForm(true);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadVideoReels();
      setIsScreenFocused(true);

      return () => {
        setIsScreenFocused(false);
      };
    }, [loadVideoReels]),
  );

  const handleUpload = async () => {
    const requiredImages = 2;
    const selectedCount = selectedImages.filter(img => img).length;

    if (selectedCount < requiredImages || !uploadPrompt.trim()) {
      Alert.alert(
        'Error',
        `Please select exactly ${requiredImages} images and enter a prompt`,
      );
      return;
    }

    // Check video generation limit for free users
    // if (isFreePlan) {
    //   const completedReels = videoReels.filter(
    //     reel => reel.status === 'COMPLETED',
    //   ).length;
    //   if (completedReels >= 2) {
    //     Alert.alert(
    //       'Video Generation Limit Reached',
    //       'You have reached the limit of 2 free videos. Upgrade to create unlimited videos.',
    //       [
    //         { text: 'Cancel', style: 'cancel' },
    //         {
    //           text: 'Upgrade',
    //           // onPress: () => {
    //           //   // Navigate to subscription screen
    //           //   navigation.navigate('SubscriptionPlans' as never);
    //           // },
    //         },
    //       ],
    //     );
    //     return;
    //   }
    // }

    setUploading(true);
    try {
      const currentUser = auth().currentUser;
      if (!currentUser) {
        Alert.alert('Error', 'User not authenticated');
        return;
      }

      const requestedDuration: number = selectedDuration;
      console.log('Selected images count:', selectedImages.filter(img => img).length);
      const isComplete = selectedImages.filter(img => img).length === 1;

      if (!uploadPrompt.trim()) {
        Alert.alert('Error', 'Please enter a video prompt');
        return;
      }

      // Final safeguard check before upload
      if (usageData) {
        const videoUsage = usageData.usage.videoReels;
        if (videoUsage.used >= videoUsage.limit) {
          Alert.alert('Limit Reached', "Usage limit exceeded. Please refresh and try again.");
          return;
        }
      }

      const finalPrompt = `Create a ${requestedDuration}-second video: ${uploadPrompt}`;

      const videoReelData = {
        prompt: finalPrompt,
        images: selectedImages.map(img => img.data),
      };

      // Call the backend API
      await apiService.createVideoReel(videoReelData);

      Alert.alert(
        'Success',
        'Video generation has started! You can track its progress in the list below.',
        [{
          text: 'OK', onPress: () => {
            setShowUploadForm(false);
            setUploadPrompt('');
            setSelectedImages([]);
            loadVideoReels();
          }
        }]
      );
    } catch (error: any) {
      console.error('Error creating video reel:', error);

      if (error.response?.status === 403) {
        const err = error.response.data;
        const isExpired = err.isExpired || false;
        Alert.alert(
          isExpired ? 'Subscription Expired' : 'Video Reel Limit Reached',
          err.error || `You've reached your video reel limit on the ${err.currentPlan} plan (${err.currentCount}/${err.currentLimit}).`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: isExpired ? 'Renew' : 'Upgrade',
              onPress: () => navigation.navigate('SubscriptionPlans' as never),
            },
          ]
        );
      } else {
        Alert.alert('Error', 'Failed to create video reel');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteReel = async (id: string) => {
    Alert.alert(
      'Delete Video',
      'Are you sure you want to delete this video reel?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await apiService.deleteVideoReel(id);
              Alert.alert('Success', 'Video reel deleted successfully');
              loadVideoReels();
            } catch (error) {
              console.error('Error deleting video reel:', error);
              Alert.alert('Error', 'Failed to delete video reel');
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  const handlePlayVideo = (videoReel: VideoReel) => {
    setSelectedVideoReel(videoReel);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setTimeout(() => {
      setSelectedVideoReel(null);
    }, 300);
  };

  // Calculate stats
  const totalReels = videoReels.filter(reel => reel.status !== 'FAILED').length;
  const completedReels = videoReels.filter(
    reel => reel.status === 'COMPLETED',
  ).length;
  const processingReels = videoReels.filter(
    reel => reel.status === 'PROCESSING' || reel.status === 'PENDING',
  ).length;

  if (loading || isSubscriptionLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6C5CE7" />
        <Text
          style={[
            styles.loadingText,
            isDarkMode ? styles.darkText : styles.lightText,
          ]}
        >
          {isSubscriptionLoading ? 'Checking subscription...' : 'Loading video reels...'}
        </Text>
      </View>
    );
  }

  // Plan-specific promotional view
  const PlanPromoView = () => {
    // ✅ Show promo video ONLY for Free Plan users with 0 reels created
    // Hide if: user has any reels (even processing/failed), or user is on paid plan
    // This ensures expired paid users who created reels don't see the promo
    if (videoReels.length > 0 || !isFreePlan) {
      return null;
    }

    return (
      <View style={styles.promoContainer}>
        <View style={styles.promoVideoContainer}>
          <Video
            source={require('../assets/Video/WhatsApp Video 2025-11-19 at 3.23.32 PM.mp4')}
            style={styles.promoVideo}
            controls={true}
            paused={!isScreenFocused}
            resizeMode="contain"
            repeat={false}
            playInBackground={false}
            playWhenInactive={false}
          />
          <View style={styles.promoDurationBadge}>
            <Text style={styles.durationText}>15s</Text>
          </View>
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
      <View
        style={[
          styles.header,
          isDarkMode ? styles.darkHeader : styles.lightHeader,
        ]}
      >
        <Text
          style={[
            styles.headerTitle,
            isDarkMode ? styles.darkText : styles.lightText,
          ]}
        >
          Video Reels
        </Text>
        <TouchableOpacity
          style={[styles.createButton, (!canCreateReels && !isGuest) && { backgroundColor: '#64748B' }]}
          onPress={handleCreatePress}
        >
          <Text style={styles.createButtonText}>
            {isGuest ? '+ Create' : (isSubscriptionLoading ? '...' : canCreateReels ? '+ Create' : '🔒 Upgrade')}
          </Text>
        </TouchableOpacity>
      </View>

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
          Your Reels
        </Text>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statsScrollContent}
        >
          <StatCard
            title="Total"
            value={totalReels}
            subtitle="Created"
            color="#6C5CE7" // Primary indigo
            isDarkMode={isDarkMode}
          />
          <StatCard
            title="Ready"
            value={completedReels}
            subtitle="To share"
            color="#4CE8E8" // Cyan accent
            isDarkMode={isDarkMode}
          />
          <StatCard
            title="Processing"
            value={processingReels}
            subtitle="In queue"
            color="#FF6EC7" // Magenta accent
            isDarkMode={isDarkMode}
          />
        </ScrollView>
      </View>

      {showUploadForm ? (
        <UploadForm
          showUploadForm={showUploadForm}
          setShowUploadForm={setShowUploadForm}
          selectedImages={selectedImages}
          setSelectedImages={setSelectedImages}
          uploadPrompt={uploadPrompt}
          setUploadPrompt={setUploadPrompt}
          uploading={uploading}
          handleUpload={handleUpload}
          maxImages={2}
          selectedDuration={selectedDuration}
          setSelectedDuration={setSelectedDuration}
          isProPlan={isProPlan}
        />
      ) : (
        <>
          <PlanPromoView />

          <FlatList
            data={videoReels}
            renderItem={({ item }) => (
              <VideoReelCard
                videoReel={item}
                onDelete={handleDeleteReel}
                viewportHeight={videoHeight}
              />
            )}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.reelsList}
            showsVerticalScrollIndicator={false}
            pagingEnabled={true}
            snapToInterval={videoHeight}
            snapToAlignment="start"
            decelerationRate="fast"
            ListFooterComponent={
              videoReels.length > 0 ? (
                <View style={styles.disclaimerContainer}>
                  <Text style={[
                    styles.disclaimerText,
                    isDarkMode ? styles.darkSubtext : styles.lightSubtext
                  ]}>
                    * Videos are automatically deleted after 30 days to save storage space.
                  </Text>
                </View>
              ) : null
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text
                  style={[
                    styles.emptyText,
                    isDarkMode ? styles.darkText : styles.lightText,
                  ]}
                >
                  Create generated video
                </Text>
                <Text
                  style={[
                    styles.emptySubtext,
                    isDarkMode ? styles.darkSubtext : styles.lightSubtext,
                  ]}
                >
                  Video creation is available on Basic and Pro plans. Use AI to generate professional videos from your property images.
                </Text>
                {(isFreePlan || isGuest) && !isSubscriptionLoading && (
                  <TouchableOpacity
                    style={styles.upgradeButton}
                    onPress={() => navigation.navigate('SubscriptionPlans' as never)}
                  >
                    <Text style={styles.upgradeButtonText}>Subscribe & Create</Text>
                  </TouchableOpacity>
                )}
              </View>
            }
          />

          {/* Remove VideoModal - videos now play inline */}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    fontFamily: 'System',
  },
  createButton: {
    backgroundColor: '#6C5CE7',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  createButtonText: {
    color: 'white',
    fontWeight: '700',
    fontFamily: 'System',
  },
  reelsList: {
    paddingBottom: 20,
  },
  // Instagram Reels-style Full-Screen Video Card
  fullScreenVideoCard: {
    width: '100%',
    position: 'relative',
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  videoReelCardVideoWrapper: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  tapLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 2,
    backgroundColor: 'transparent',
  },
  fullScreenVideo: {
    width: '100%',
    height: '100%',
  },
  // Play/Pause Icon Overlay
  playPauseOverlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -50 }, { translateY: -50 }],
    zIndex: 100,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Gradient Overlays
  topGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: 'rgba(0,0,0,0.4)',
    zIndex: 1,
  },
  bottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 150,
    backgroundColor: 'rgba(0,0,0,0.6)',
    zIndex: 1,
  },
  // Right Side: Vertical Icon Stack (Instagram Style)
  rightIconStack: {
    position: 'absolute',
    right: 12,
    bottom: 100,
    flexDirection: 'column',
    alignItems: 'center',
    gap: 20,
    zIndex: 10,
  },
  actionIconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  durationBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  durationBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'System',
  },
  // Bottom Left: Caption/Prompt (Instagram Style)
  bottomLeftCaption: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 80,
    zIndex: 10,
  },
  captionText: {
    fontSize: 14,
    fontWeight: '400',
    color: '#FFFFFF',
    marginBottom: 4,
    fontFamily: 'System',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
    lineHeight: 18,
  },
  captionSubtext: {
    fontSize: 11,
    color: '#FFFFFF',
    opacity: 0.8,
    fontFamily: 'System',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  // Processing Overlay
  processingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(108, 92, 231, 0.1)',
    zIndex: 5,
  },
  processingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
    color: '#6C5CE7',
    fontFamily: 'System',
  },
  // Failed Overlay
  failedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    zIndex: 5,
  },
  failedText: {
    fontSize: 60,
    marginBottom: 12,
  },
  failedLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ef4444',
    fontFamily: 'System',
  },
  // Keep old styles that are still used
  reelCard: {
    borderRadius: 16,
    padding: 0,
    marginBottom: 16,
    width: '48%',
    position: 'relative',
    overflow: 'hidden',
  },
  darkReelCard: {
    backgroundColor: '#24274A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  lightReelCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#EDF0F7',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  reelHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 8,
    zIndex: 10,
  },
  reelPrompt: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
    marginRight: 6,
    fontFamily: 'System',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    fontSize: 9,
    color: '#FFFFFF',
    fontWeight: '700',
    textTransform: 'uppercase',
    fontFamily: 'System',
    letterSpacing: 0.5,
  },
  reelContent: {
    position: 'relative',
  },
  darkPlaceholder: {
    color: '#B0B8D0',
  },
  lightPlaceholder: {
    color: '#5C668C',
  },
  videoPlaceholder: {
    fontSize: 16,
    fontFamily: 'System',
  },
  buttonRow: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  playButton: {
    backgroundColor: '#6C5CE7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    flex: 1,
    marginRight: 4,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3,
  },
  playButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: 'System',
  },
  shareButton: {
    backgroundColor: '#4CE8E8',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    flex: 1,
    marginLeft: 4,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3,
  },
  shareButtonText: {
    color: '#1A1F71',
    fontSize: 11,
    fontWeight: '700',
    fontFamily: 'System',
  },
  darkProcessingText: {
    color: '#f59e0b',
  },
  lightProcessingText: {
    color: '#d97706',
  },
  reelFooter: {
    position: 'absolute',
    bottom: 48,
    left: 8,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reelDate: {
    fontSize: 10,
    fontFamily: 'System',
    color: '#FFFFFF',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
  },
  reelDuration: {
    fontSize: 10,
    fontFamily: 'System',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
  },
  darkFooterText: {
    color: '#FFFFFF',
  },
  lightFooterText: {
    color: '#FFFFFF',
  },
  darkDuration: {
    color: '#FF6EC7',
  },
  lightDuration: {
    color: '#FF6EC7',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    marginTop: 40,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
    fontFamily: 'System',
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
    fontFamily: 'System',
  },
  darkSubtext: {
    color: '#B0B8D0',
  },
  lightSubtext: {
    color: '#5C668C',
  },
  upgradeButton: {
    backgroundColor: '#6C5CE7',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  upgradeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  uploadForm: {
    flex: 1,
  },
  uploadScrollView: {
    flex: 1,
  },
  uploadScrollContent: {
    padding: 24,
    paddingBottom: 100,
  },
  uploadTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 20,
    textAlign: 'center',
    fontFamily: 'System',
  },
  promptInput: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
    fontFamily: 'System',
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    textAlignVertical: 'top',
    fontFamily: 'System',
  },
  darkTextInput: {
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255,255,255,0.1)',
    color: '#FFFFFF',
  },
  lightTextInput: {
    borderColor: '#EDF0F7',
    backgroundColor: '#FFFFFF',
    color: '#1A1F71',
  },
  imageUploadSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 15,
    fontFamily: 'System',
  },
  imageStep: {
    marginBottom: 15,
  },
  stepLabel: {
    fontSize: 14,
    marginBottom: 8,
    fontFamily: 'System',
  },
  darkStepLabel: {
    color: '#B0B8D0',
  },
  lightStepLabel: {
    color: '#5C668C',
  },
  imageSelectButton: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  darkImageSelect: {
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  lightImageSelect: {
    borderColor: '#EDF0F7',
    backgroundColor: '#F3F4F6',
  },
  imageSelected: {
    borderColor: '#6C5CE7',
  },
  selectImageText: {
    fontSize: 16,
    fontFamily: 'System',
  },
  darkSelectText: {
    color: '#B0B8D0',
  },
  lightSelectText: {
    color: '#5C668C',
  },
  selectedImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
  },
  uploadActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
  },
  darkContainer: {
    backgroundColor: '#2C2F5A',
  },
  lightContainer: {
    backgroundColor: '#F8FAFF',
  },
  darkHeader: {
    backgroundColor: '#2C2F5A',
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  lightHeader: {
    backgroundColor: '#F8FAFF',
    borderBottomColor: '#EDF0F7',
  },
  darkText: {
    color: '#FFFFFF',
  },
  lightText: {
    color: '#1A1F71',
  },
  cancelButton: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    flex: 1,
    marginRight: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  cancelButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  uploadButton: {
    backgroundColor: '#6C5CE7',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    flex: 1,
    marginLeft: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  uploadButtonDisabled: {
    backgroundColor: '#64748b',
  },
  uploadButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
    marginRight: 10,
    fontFamily: 'System',
    color: '#FFFFFF',
  },
  modalCloseButton: {
    padding: 5,
  },
  modalCloseText: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: '700',
    fontFamily: 'System',
  },
  modalVideoWrapper: {
    position: 'relative',
    width: '100%',
    height: 400,
    backgroundColor: '#000',
  },
  modalVideoPlayer: {
    width: '100%',
    height: 400,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  noVideoText: {
    color: '#B0B8D0',
    textAlign: 'center',
    fontSize: 16,
    fontFamily: 'System',
  },
  bufferingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  customControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  controlButton: {
    backgroundColor: '#6C5CE7',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 25,
    marginHorizontal: 10,
  },
  controlButtonActive: {
    backgroundColor: '#10b981',
  },
  controlButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  freePlanContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  sampleVideoContainer: {
    width: '100%',
    height: 300,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
    shadowColor: 'rgba(0,0,0,0.3)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  sampleVideo: {
    width: '100%',
    height: '100%',
  },
  freePlanMessage: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  freePlanTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 10,
    textAlign: 'center',
    fontFamily: 'System',
  },
  freePlanText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    fontFamily: 'System',
  },
  // upgradeButton: {
  //   backgroundColor: '#6C5CE7',
  //   paddingHorizontal: 24,
  //   paddingVertical: 12,
  //   borderRadius: 25,
  //   shadowColor: '#000',
  //   shadowOffset: { width: 0, height: 12 },
  //   shadowOpacity: 0.25,
  //   shadowRadius: 20,
  //   elevation: 6,
  // },
  // upgradeButtonText: {
  //   color: 'white',
  //   fontSize: 16,
  //   fontWeight: '700',
  //   fontFamily: 'System',
  // },
  promoContainer: {
    margin: 24,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  promoVideoContainer: {
    position: 'relative',
    width: '100%',
    height: 200,
    backgroundColor: '#000',
  },
  promoVideo: {
    width: '100%',
    height: '100%',
  },
  promoDurationBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  durationText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: 'System',
  },
  promoMessage: {
    padding: 16,
    alignItems: 'center',
  },
  promoText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 10,
    fontFamily: 'System',
  },
  statsHeader: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  statsHeaderTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
    fontFamily: 'System',
  },
  statsScrollContent: {
    paddingRight: 16,
    gap: 12,
  },
  statCard: {
    borderRadius: 12,
    padding: 12,
    minWidth: 120,
    position: 'relative',
  },
  darkStatCard: {
    backgroundColor: '#24274A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  lightStatCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#EDF0F7',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  statAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
    fontFamily: 'System',
  },
  darkStatValue: {
    color: '#FFFFFF',
  },
  lightStatValue: {
    color: '#1A1F71',
  },
  statTitle: {
    fontSize: 10,
    textTransform: 'uppercase',
    fontWeight: '600',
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
  limitReachedContainer: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
  },
  limitReachedTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 12,
    textAlign: 'center',
    fontFamily: 'System',
  },
  limitReachedMessage: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    fontFamily: 'System',
  },
  createPromoButton: {
    backgroundColor: '#6C5CE7',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  createPromoButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  // Duration Selector Styles
  durationSelector: {
    marginBottom: 20,
  },
  durationOptions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  durationOption: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
  },
  darkDurationOption: {
    backgroundColor: '#1A1F71',
    borderColor: '#4A4E7A',
  },
  lightDurationOption: {
    backgroundColor: '#F0F2FF',
    borderColor: '#E0E5FF',
  },
  durationOptionSelected: {
    borderColor: '#6C5CE7',
    backgroundColor: '#6C5CE720',
  },
  durationOptionText: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'System',
  },
  durationOptionTextSelected: {
    color: '#6C5CE7',
    fontWeight: '700',
  },
  // New Styles
  reelTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flex: 1,
  },
  cardDeleteButton: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
  },
  disclaimerContainer: {
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    marginTop: 10,
  },
  disclaimerText: {
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
  },
});

export default ReelsScreen;
