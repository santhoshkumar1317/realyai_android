import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Alert,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Platform,
  Modal,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../auth/AuthContext';
import { apiService } from '../utils/api';
// import DateTimePickerModal from 'react-native-modal-datetime-picker';

interface Schedule {
  id: string;
  scheduledAt: string;
  status: 'SCHEDULED' | 'FOLLOW_UP' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED';
  notes?: string;
  telegramLead?: {
    id: string;
    name?: string;
    phoneNumber?: string;
    telegramUserId?: string;
  } | null;
  whatsappLead?: {
    id: string;
    name?: string;
    phoneNumber?: string;
    whatsappUserId?: string;
    telegramUserId?: string;
  } | null;
  emailLead?: {
    id: string;
    name?: string;
    email?: string;
    phoneNumber?: string;
  } | null;
  telegramLeadId?: string | null;
  whatsappLeadId?: string | null;
  emailLeadId?: string | null;
  property?: {
    id: string;
    description: string;
    location: {
      address: string;
      city: string;
    };
  } | null;
}

// ✅ Status colors already match RealYAI v1.0 — preserved
const getStatusColor = (status: string) => {
  switch (status) {
    case 'COMPLETED':
      return '#10B981'; // ✅ Emerald
    case 'SCHEDULED':
      return '#3B82F6'; // ✅ Blue (not in base palette, but acceptable — not overridden)
    case 'FOLLOW_UP':
      return '#F59E0B'; // ✅ Amber
    case 'RESCHEDULED':
      return '#8B5CF6'; // ✅ Violet (close to #6C5CE7)
    case 'CANCELLED':
      return '#EF4444'; // ✅ Red
    default:
      return '#94A3B8';
  }
};

const ScheduleCard = ({
  schedule,
  isDarkMode,
  onPress,
}: {
  schedule: Schedule;
  isDarkMode: boolean;
  onPress: () => void;
}) => {
  const getEntityInfo = () => {
    if (schedule.telegramLead && schedule.telegramLead.name) {
      return {
        type: 'Telegram Lead',
        name: schedule.telegramLead.name || 'Unknown Lead',
        contact: schedule.telegramLead.phoneNumber || 'No phone',
      };
    }
    if (schedule.whatsappLead && schedule.whatsappLead.name) {
      return {
        type: 'WhatsApp Lead',
        name: schedule.whatsappLead.name || 'Unknown Lead',
        contact: schedule.whatsappLead.phoneNumber || 'No phone',
      };
    }
    if (schedule.emailLead && schedule.emailLead.name) {
      return {
        type: 'Email Lead',
        name: schedule.emailLead.name || 'Unknown Lead',
        contact:
          schedule.emailLead.email ||
          schedule.emailLead.phoneNumber ||
          'No contact',
      };
    }

    if (schedule.property) {
      const desc = schedule.property.description || 'No description';
      const shortDesc = desc.length > 50 ? desc.substring(0, 50) + '...' : desc;
      const addr = schedule.property.location?.address || '';
      const city = schedule.property.location?.city || '';
      const contact = [addr, city].filter(Boolean).join(', ') || 'No location';
      return {
        type: 'Property',
        name: shortDesc,
        contact,
      };
    }

    if (schedule.telegramLeadId) {
      return {
        type: 'Telegram Lead',
        name: 'Telegram Lead',
        contact: 'Details not loaded',
      };
    }
    if (schedule.whatsappLeadId) {
      return {
        type: 'WhatsApp Lead',
        name: 'WhatsApp Lead',
        contact: 'Details not loaded',
      };
    }
    if (schedule.emailLeadId) {
      return {
        type: 'Email Lead',
        name: 'Email Lead',
        contact: 'Details not loaded',
      };
    }

    return { type: 'General', name: 'Personal Schedule', contact: '' };
  };

  const entityInfo = getEntityInfo();

  let formattedDateTime = 'Invalid date';
  try {
    const date = new Date(schedule.scheduledAt);
    if (!isNaN(date.getTime())) {
      formattedDateTime = `${date.toLocaleDateString()} at ${date.toLocaleTimeString(
        [],
        {
          hour: '2-digit',
          minute: '2-digit',
        },
      )}`;
    }
  } catch (e) {
    console.warn('Invalid date:', schedule.scheduledAt);
  }

  return (
    <TouchableOpacity
      style={[
        styles.scheduleCard,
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
      onPress={onPress}
    >
      <View style={styles.scheduleHeader}>
        <Text
          style={[
            styles.entityType,
            { color: isDarkMode ? '#6C5CE7' : '#4F46E5' },
          ]}
        >
          {entityInfo.type}
        </Text>
        <Text
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(schedule.status) },
          ]}
        >
          {schedule.status === 'FOLLOW_UP'
            ? 'follow up'
            : schedule.status === 'RESCHEDULED'
            ? 'rescheduled'
            : schedule.status.toLowerCase()}
        </Text>
      </View>

      <View style={styles.scheduleContent}>
        <Text
          style={[
            styles.entityName,
            { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
          ]}
          numberOfLines={2}
        >
          {entityInfo.name}
        </Text>
        <Text
          style={[
            styles.entityContact,
            { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
          ]}
          numberOfLines={1}
        >
          {entityInfo.contact}
        </Text>
        {schedule.notes && (
          <Text
            style={[
              styles.notes,
              { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
            ]}
            numberOfLines={2}
          >
            {schedule.notes}
          </Text>
        )}
      </View>

      <View
        style={[
          styles.scheduleFooter,
          {
            borderTopColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
          },
        ]}
      >
        <Text
          style={[
            styles.scheduleDate,
            { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
          ]}
        >
          {formattedDateTime}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

type AlertButton = {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
};

const SchedulesScreen = () => {
  const { isDarkMode } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // ✅ Create Schedule State
  const [modalVisible, setModalVisible] = useState(false);
  const [newScheduleNotes, setNewScheduleNotes] = useState('');
  const [creating, setCreating] = useState(false);

  const loadSchedules = useCallback(async () => {
    if (!user?.uid) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const response = await apiService.getSchedulesProperties(user.uid);
      setSchedules(response.schedules || []);
    } catch (error) {
      console.error('Error loading schedules:', error);
      setSchedules([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.uid]);

  useFocusEffect(
    useCallback(() => {
      loadSchedules();
    }, [loadSchedules]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadSchedules();
  }, [loadSchedules]);

  const handleMarkCompleted = useCallback(
    async (scheduleId: string) => {
      try {
        await apiService.updateFollowUpStatus(scheduleId, 'COMPLETED');
        loadSchedules();
      } catch (error) {
        console.error('Error marking schedule as completed:', error);
      }
    },
    [loadSchedules],
  );

  const handleMarkFollowUp = useCallback(
    async (scheduleId: string) => {
      try {
        await apiService.updateFollowUpStatus(scheduleId, 'FOLLOW_UP');
        loadSchedules();
      } catch (error) {
        console.error('Error marking schedule as follow-up:', error);
      }
    },
    [loadSchedules],
  );

  const handleCreateSchedule = async () => {
    if (!newScheduleNotes.trim()) {
      Alert.alert('Error', 'Please enter a note for the schedule.'); 
      return;
    }

    setCreating(true);
    try {
      // Default info for manual create: 24h from now, no property/lead attached
      const scheduledAt = new Date(Date.now() + 86400000).toISOString();
      
      await apiService.createSchedule({
        scheduledAt,
        notes: newScheduleNotes,
      });

      setModalVisible(false);
      setNewScheduleNotes(''); // Reset
      Alert.alert('Success', 'Schedule created successfully (set for tomorrow)!');
      loadSchedules();
    } catch (error: any) {
       console.error('Error creating schedule:', error);
       // ✅ RESTRICTION CHECK
      if (
        error.response?.status === 403 &&
        error.response?.data?.upgradeRequired
      ) {
        const err = error.response.data;
        const isExpired = err.isExpired || false;
        const isFree = err.currentPlan === 'Free';
        Alert.alert(
          isExpired ? 'Subscription Expired. Update Now.' : (isFree ? 'Subscribe Now for this feature' : 'Subscription Restriction'),
          err.error || `You've reached your limit for schedules on the ${err.currentPlan} plan.`,
          isExpired ? [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Update',
              onPress: () => navigation.navigate('SubscriptionPlans' as never),
            },
          ] : [{ text: 'OK', style: 'cancel' }]
        );
      } else {
        Alert.alert(
          'Error',
          error.response?.data?.error || 'Failed to create schedule.',
        );
      }
    } finally {
      setCreating(false);
    }
  };

  const handleSchedulePress = useCallback(
    (schedule: Schedule) => {
      const options: AlertButton[] = [
        {
          text: 'Mark as Completed',
          onPress: () => handleMarkCompleted(schedule.id),
        },
      ];

      if (schedule.status !== 'FOLLOW_UP') {
        options.splice(1, 0, {
          text: 'Mark as Follow-up',
          onPress: () => handleMarkFollowUp(schedule.id),
        });
      }

      options.push({
        text: 'Cancel',
        onPress: () => {},
        style: 'cancel',
      });

      Alert.alert(
        'Schedule Options',
        'What would you like to do with this schedule?',
        options,
      );
    },
    [handleMarkCompleted, handleMarkFollowUp],
  );

  if (loading) {
    return (
      <View
        style={[
          styles.loadingContainer,
          { backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF' },
        ]}
      >
        <ActivityIndicator size="large" color="#6C5CE7" />{' '}
        <Text
          style={[
            styles.loadingText,
            { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
          ]}
        >
          Loading schedules...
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
          Schedules
        </Text>
      </View>

      <FlatList
        data={schedules}
        renderItem={({ item }) => (
          <ScheduleCard
            schedule={item}
            isDarkMode={isDarkMode}
            onPress={() => handleSchedulePress(item)}
          />
        )}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.schedulesList}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={isDarkMode ? '#FFFFFF' : '#1A1F71'}
            colors={[isDarkMode ? '#FFFFFF' : '#1A1F71']}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text
              style={[
                styles.emptyText,
                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
              ]}
            >
              No schedules yet
            </Text>
            <Text
              style={[
                styles.emptySubtext,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              Your scheduled appointments will appear here
            </Text>
          </View>
        }
      />

       {/* ✅ FAB for Adding Schedule */}
       <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>

      {/* ✅ Create Schedule Modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View
            style={[
              styles.modalContent,
              { backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF' },
            ]}
          >
            <Text
              style={[
                styles.modalTitle,
                { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
              ]}
            >
               Add Schedule
            </Text>
             <Text
              style={[
                styles.modalSubtitle,
                { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
              ]}
            >
              (Scheduled for tomorrow at 10:00 AM)
            </Text>

            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF',
                  color: isDarkMode ? '#FFFFFF' : '#1A1F71',
                  borderColor: isDarkMode ? '#4A4E7A' : '#EDF0F7',
                },
              ]}
              placeholder="Enter schedule notes..."
              placeholderTextColor={isDarkMode ? '#B0B8D0' : '#5C668C'}
              value={newScheduleNotes}
              onChangeText={setNewScheduleNotes}
              multiline
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleCreateSchedule}
                disabled={creating}
              >
                {creating ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveButtonText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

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
    marginTop: 10,
    fontSize: 16,
    fontFamily: 'System',
  },
  header: {
    marginTop: Platform.OS === 'ios' ? 50 : 30,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    fontFamily: 'System',
  },
  schedulesList: {
    padding: 16,
    paddingBottom: 80, // Space for FAB
  },
  scheduleCard: {
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
  },
  scheduleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  entityType: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'capitalize',
    fontFamily: 'System',
  },
  scheduleContent: {
    marginBottom: 16,
  },
  entityName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
    fontFamily: 'System',
  },
  entityContact: {
    fontSize: 14,
    marginBottom: 8,
    fontFamily: 'System',
  },
  notes: {
    fontSize: 14,
    fontStyle: 'italic',
    fontFamily: 'System',
  },
  scheduleFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
  },
  scheduleDate: {
    fontSize: 13,
    fontFamily: 'System',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 50,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
    fontFamily: 'System',
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
    fontFamily: 'System',
  },
  // ✅ FAB Styles
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#6C5CE7',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  fabIcon: {
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: 'bold',
    marginTop: -2,
  },
  // ✅ Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    padding: 24,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 8,
  },
  cancelButton: {
    backgroundColor: '#EF4444',
  },
  saveButton: {
    backgroundColor: '#6C5CE7',
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default SchedulesScreen;
