import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { apiService } from '../utils/api';

const FeedbackScreen = () => {
  const navigation = useNavigation();
  const { isDarkMode } = useTheme();
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    rating: 0,
    impressed: '',
    suggestions: '',
  });

  const handleRatingPress = (rating: number) => {
    setFormData(prev => ({ ...prev, rating }));
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (formData.rating === 0) {
      Alert.alert('Error', 'Please select a rating');
      return;
    }
    if (!formData.impressed.trim()) {
      Alert.alert('Error', 'Please tell us what impressed you');
      return;
    }
    if (!formData.suggestions.trim()) {
      Alert.alert('Error', 'Please provide your suggestions');
      return;
    }

    setSubmitting(true);
    try {
      await apiService.submitFeedback({
        rating: formData.rating,
        impressed: formData.impressed.trim(),
        suggestions: formData.suggestions.trim(),
      });
      Alert.alert('Thank You!', 'Your feedback has been submitted successfully', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error: any) {
      console.error('Error submitting feedback:', error);
      Alert.alert('Error', 'Failed to submit feedback. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = () => {
    return (
      <View style={styles.starsContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity
            key={star}
            onPress={() => handleRatingPress(star)}
            style={styles.starButton}
          >
            <Text
              style={[
                styles.star,
                {
                  color: star <= formData.rating ? '#FFD700' : (isDarkMode ? '#4A4E7A' : '#EDF0F7'),
                },
              ]}
            >
              ★
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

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
          style={[
            styles.headerTitle,
            { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
          ]}
        >
          Feedback
        </Text>
        <Text
          style={[
            styles.headerSubtitle,
            { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
          ]}
        >
          Help us improve your experience
        </Text>
      </View>

      <View style={styles.content}>
        {/* Rating Section */}
        <View
          style={[
            styles.section,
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
              styles.sectionTitle,
              { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
            ]}
          >
            Rate Your Experience *
          </Text>
          {renderStars()}
          <Text
            style={[
              styles.ratingText,
              { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
            ]}
          >
            {formData.rating > 0 ? `${formData.rating} star${formData.rating > 1 ? 's' : ''}` : 'Tap to rate'}
          </Text>
        </View>

        {/* Impressed Section */}
        <View
          style={[
            styles.section,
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
              styles.sectionTitle,
              { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
            ]}
          >
            What impressed you with this app? *
          </Text>
          <TextInput
            style={[
              styles.textArea,
              {
                backgroundColor: isDarkMode ? '#2C2F5A' : '#FFFFFF',
                borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                color: isDarkMode ? '#FFFFFF' : '#1A1F71',
              },
            ]}
            value={formData.impressed}
            onChangeText={value => handleInputChange('impressed', value)}
            placeholder="Tell us what you liked..."
            placeholderTextColor={isDarkMode ? '#767FAB' : '#94A3B8'}
            selectionColor="#6C5CE7"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        {/* Suggestions Section */}
        <View
          style={[
            styles.section,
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
              styles.sectionTitle,
              { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
            ]}
          >
            What are your suggestions for features? *
          </Text>
          <TextInput
            style={[
              styles.textArea,
              {
                backgroundColor: isDarkMode ? '#2C2F5A' : '#FFFFFF',
                borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                color: isDarkMode ? '#FFFFFF' : '#1A1F71',
              },
            ]}
            value={formData.suggestions}
            onChangeText={value => handleInputChange('suggestions', value)}
            placeholder="Share your ideas for new features..."
            placeholderTextColor={isDarkMode ? '#767FAB' : '#94A3B8'}
            selectionColor="#6C5CE7"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[
              styles.submitButton,
              {
                backgroundColor: submitting ? '#9C94F0' : '#6C5CE7',
                borderRadius: 16,
                ...Platform.select({
                  ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.15,
                    shadowRadius: 8,
                  },
                  android: {
                    elevation: 3,
                  },
                }),
              },
            ]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>Submit Feedback</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.cancelButton,
              {
                backgroundColor: isDarkMode ? '#2C2F5A' : '#F1F5F9',
                borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                borderRadius: 16,
              },
            ]}
            onPress={() => navigation.goBack()}
            disabled={submitting}
          >
            <Text
              style={[
                styles.cancelButtonText,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Cancel
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    marginTop: Platform.OS === 'ios' ? 50 : 30,
    padding: 20,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 6,
    fontFamily: 'System',
  },
  headerSubtitle: {
    fontSize: 16,
    fontFamily: 'System',
  },
  content: {
    padding: 16,
  },
  section: {
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
    fontFamily: 'System',
  },
  starsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 10,
  },
  starButton: {
    padding: 5,
  },
  star: {
    fontSize: 40,
  },
  ratingText: {
    textAlign: 'center',
    fontSize: 14,
    fontFamily: 'System',
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    fontFamily: 'System',
    minHeight: 100,
  },
  actions: {
    marginTop: 24,
    marginBottom: 40,
  },
  submitButton: {
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginBottom: 12,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  cancelButton: {
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
});

export default FeedbackScreen;