
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';

import { COLORS, RADIUS, SPACING } from '../theme';
import { useAuth } from '../context/AuthContext';
import {
  cancelBooking,
  checkInBooking,
  getMyBookings,
  hideBookings,
} from '../services/bookingsApi';
import { sessions } from '../data/sessions';
import type { RootStackParamList } from '../navigation/RootNavigator';

type BookingStatus = 'All' | 'Pending' | 'Confirmed' | 'Completed';

type BookingItem = {
  id: number;
  user_id: string;
  session_id: number;
  student_id: string;
  topic: string;
  status: string;
  checked_in: boolean;
  created_at: string;
  hidden_at?: string | null;
};

const FILTERS: BookingStatus[] = [
  'All',
  'Pending',
  'Confirmed',
  'Completed',
];

function getDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
) {
  const earthRadius = 6371000;
  const toRadians = (value: number) => (value * Math.PI) / 180;

  const latitudeDifference = toRadians(lat2 - lat1);
  const longitudeDifference = toRadians(lng2 - lng1);

  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(longitudeDifference / 2) ** 2;

  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function MyBookingsScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;

  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [filter, setFilter] = useState<BookingStatus>('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [checkingInId, setCheckingInId] = useState<number | null>(null);
  const [remindingId, setRemindingId] = useState<number | null>(null);
  const [cancellingReminderId, setCancellingReminderId] =
    useState<number | null>(null);

  const [reminderNotificationIds, setReminderNotificationIds] =
    useState<Record<number, string>>({});

  // Multi-select state
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [hidingSelected, setHidingSelected] = useState(false);

  const loadBookings = useCallback(async (refresh = false) => {
    if (!userId) {
      setBookings([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError('');

    try {
      const result = await getMyBookings(userId);
      setBookings(result as BookingItem[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load your bookings.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void loadBookings();
    }, [loadBookings]),
  );

  const visibleBookings = bookings.filter(
    (booking) => filter === 'All' || booking.status === filter,
  );

  const allVisibleSelected =
    visibleBookings.length > 0 &&
    visibleBookings.every((booking) => selectedIds.has(booking.id));

  const handleToggleSelectionMode = () => {
    if (selectionMode) {
      setSelectedIds(new Set());
      setSelectionMode(false);
    } else {
      setSelectedIds(new Set());
      setSelectionMode(true);
    }
  };

  const handleToggleBooking = (bookingId: number) => {
    setSelectedIds((current) => {
      const updated = new Set(current);

      if (updated.has(bookingId)) {
        updated.delete(bookingId);
      } else {
        updated.add(bookingId);
      }

      return updated;
    });
  };

  const handleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((current) => {
        const updated = new Set(current);
        visibleBookings.forEach((booking) => updated.delete(booking.id));
        return updated;
      });
    } else {
      setSelectedIds((current) => {
        const updated = new Set(current);
        visibleBookings.forEach((booking) => updated.add(booking.id));
        return updated;
      });
    }
  };

  const handleHideSelected = () => {
    if (!userId || selectedIds.size === 0 || hidingSelected) return;

    const idsToHide = Array.from(selectedIds);

    Alert.alert(
      'Hide selected bookings?',
      `${idsToHide.length} selected booking(s) will be hidden from My Bookings. The records will remain محفوظ in Supabase.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Selected',
          style: 'destructive',
          onPress: async () => {
            setHidingSelected(true);

            try {
              await hideBookings(idsToHide, userId);

              setBookings((current) =>
                current.filter((booking) => !selectedIds.has(booking.id)),
              );

              setSelectedIds(new Set());
              setSelectionMode(false);

              Alert.alert(
                'Bookings hidden',
                'The selected bookings are now hidden from My Bookings. Their records remain in Supabase.',
              );
            } catch (err) {
              Alert.alert(
                'Unable to hide bookings',
                err instanceof Error ? err.message : 'Please try again.',
              );
            } finally {
              setHidingSelected(false);
            }
          },
        },
      ],
    );
  };

  const handleBookAgain = (booking: BookingItem) => {
    const sessionInfo = sessions.find(
      (item) => item.id === booking.session_id,
    );

    if (!sessionInfo) {
      Alert.alert(
        'Session unavailable',
        'The details of this tutoring session could not be found.',
      );
      return;
    }

    navigation.navigate('BookSession', {
      sessionId: booking.session_id,
    });
  };

  const handleCheckIn = async (booking: BookingItem) => {
    if (!userId) return;

    const sessionInfo = sessions.find(
      (item) => item.id === booking.session_id,
    );

    if (!sessionInfo) {
      Alert.alert('Check In failed', 'Session details are unavailable.');
      return;
    }

    setCheckingInId(booking.id);

    try {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        Alert.alert(
          'Location permission required',
          'Please allow location access to check in.',
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const distance = getDistanceMeters(
        position.coords.latitude,
        position.coords.longitude,
        sessionInfo.lat,
        sessionInfo.lng,
      );

      if (distance > 200) {
        Alert.alert(
          'You are too far away',
          `You are approximately ${Math.round(distance)} meters from the session location. You must be within 200 meters to check in.`,
        );
        return;
      }

      await checkInBooking(booking.id, userId);

      setBookings((current) =>
        current.map((item) =>
          item.id === booking.id
            ? { ...item, checked_in: true }
            : item,
        ),
      );

      Alert.alert('Check In successful', 'Your attendance has been recorded.');
    } catch (err) {
      Alert.alert(
        'Check In failed',
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setCheckingInId(null);
    }
  };

  const handleReminder = async (booking: BookingItem) => {
    const sessionInfo = sessions.find(
      (item) => item.id === booking.session_id,
    );

    if (!sessionInfo) {
      Alert.alert('Reminder failed', 'Session details are unavailable.');
      return;
    }

    setRemindingId(booking.id);

    try {
      const permission = await Notifications.requestPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Notification permission required',
          'Please allow notifications to receive your session reminder.',
        );
        return;
      }

      const notificationId =
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Tutoring session reminder',
            body: `${sessionInfo.subject} with ${sessionInfo.tutor} is ready for your reminder test.`,
            sound: true,
            data: { bookingId: booking.id },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: 5,
          },
        });

      setReminderNotificationIds((current) => ({
        ...current,
        [booking.id]: notificationId,
      }));

      Alert.alert(
        'Reminder Set',
        `Your notification for ${sessionInfo.subject} will arrive in 5 seconds. You can cancel it before it arrives.`,
      );
    } catch (err) {
      Alert.alert(
        'Reminder failed',
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setRemindingId(null);
    }
  };

  const handleCancelReminder = async (booking: BookingItem) => {
    const notificationId = reminderNotificationIds[booking.id];

    if (!notificationId) return;

    setCancellingReminderId(booking.id);

    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);

      setReminderNotificationIds((current) => {
        const updated = { ...current };
        delete updated[booking.id];
        return updated;
      });

      Alert.alert(
        'Reminder Cancelled',
        'Your scheduled notification has been cancelled.',
      );
    } catch (err) {
      Alert.alert(
        'Cancel Reminder failed',
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setCancellingReminderId(null);
    }
  };

  const handleCancel = (booking: BookingItem) => {
    Alert.alert(
      'Cancel booking?',
      'Are you sure you want to cancel this tutoring session?',
      [
        { text: 'Keep Booking', style: 'cancel' },
        {
          text: 'Cancel Booking',
          style: 'destructive',
          onPress: async () => {
            if (!userId) return;

            setCancellingId(booking.id);

            try {
              await cancelBooking(booking.id, userId);

              const notificationId = reminderNotificationIds[booking.id];

              if (notificationId) {
                await Notifications.cancelScheduledNotificationAsync(
                  notificationId,
                );

                setReminderNotificationIds((current) => {
                  const updated = { ...current };
                  delete updated[booking.id];
                  return updated;
                });
              }

              setBookings((current) =>
                current.filter((item) => item.id !== booking.id),
              );

              setSelectedIds((current) => {
                const updated = new Set(current);
                updated.delete(booking.id);
                return updated;
              });

              Alert.alert(
                'Booking cancelled',
                'Your booking has been cancelled.',
              );
            } catch (err) {
              Alert.alert(
                'Cancellation failed',
                err instanceof Error ? err.message : 'Please try again.',
              );
            } finally {
              setCancellingId(null);
            }
          },
        },
      ],
    );
  };

  const renderBooking = ({ item }: { item: BookingItem }) => {
    const sessionInfo = sessions.find(
      (sessionItem) => sessionItem.id === item.session_id,
    );

    const canManage =
      item.status === 'Pending' || item.status === 'Confirmed';

    const canCheckIn = canManage && !item.checked_in;
    const reminderSet = Boolean(reminderNotificationIds[item.id]);
    const isCompleted = item.status === 'Completed';
    const isSelected = selectedIds.has(item.id);

    return (
      <Pressable
        disabled={!selectionMode}
        onPress={() => handleToggleBooking(item.id)}
        style={[
          styles.bookingCard,
          selectionMode && isSelected && styles.selectedCard,
        ]}
      >
        <View style={styles.cardTop}>
          {selectionMode ? (
            <Pressable
              onPress={() => handleToggleBooking(item.id)}
              style={styles.checkboxTouch}
              hitSlop={8}
            >
              <View
                style={[
                  styles.checkbox,
                  isSelected && styles.checkboxSelected,
                ]}
              >
                {isSelected ? (
                  <Text style={styles.checkboxTick}>✓</Text>
                ) : null}
              </View>
            </Pressable>
          ) : null}

          <View style={styles.cardHeading}>
            <Text style={styles.subject}>
              {sessionInfo?.subject ?? 'Tutoring Session'}
            </Text>
            <Text style={styles.tutor}>
              {sessionInfo
                ? `Tutor: ${sessionInfo.tutor}`
                : 'Session details unavailable'}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              isCompleted
                ? styles.completedBadge
                : item.status === 'Confirmed'
                  ? styles.confirmedBadge
                  : styles.pendingBadge,
            ]}
          >
            <Text style={styles.statusText}>{item.status}</Text>
          </View>
        </View>

        {sessionInfo ? (
          <>
            <Text style={styles.detail}>
              {sessionInfo.day} • {sessionInfo.start_time} - {sessionInfo.end_time}
            </Text>
            <Text style={styles.detail}>{sessionInfo.room}</Text>
          </>
        ) : null}

        <View style={styles.separator} />

        <Text style={styles.topicLabel}>Learning topic</Text>
        <Text style={styles.topic}>{item.topic}</Text>
        <Text style={styles.studentId}>Student ID: {item.student_id}</Text>

        {item.checked_in ? (
          <Text style={styles.checkedIn}>✓ Checked In</Text>
        ) : null}

        {!selectionMode ? (
          <>
            {isCompleted ? (
              <Pressable
                style={({ pressed }) => [
                  styles.bookAgainButton,
                  pressed && styles.pressed,
                ]}
                onPress={() => handleBookAgain(item)}
              >
                <Text style={styles.bookAgainText}>Book Again</Text>
              </Pressable>
            ) : null}

            {canCheckIn ? (
              <Pressable
                style={({ pressed }) => [
                  styles.checkInButton,
                  pressed && styles.pressed,
                  checkingInId === item.id && styles.disabled,
                ]}
                disabled={checkingInId === item.id}
                onPress={() => void handleCheckIn(item)}
              >
                {checkingInId === item.id ? (
                  <ActivityIndicator color={COLORS.surface} />
                ) : (
                  <Text style={styles.actionButtonText}>Check In</Text>
                )}
              </Pressable>
            ) : null}

            {canManage && !reminderSet ? (
              <Pressable
                style={({ pressed }) => [
                  styles.reminderButton,
                  pressed && styles.pressed,
                  remindingId === item.id && styles.disabled,
                ]}
                disabled={remindingId === item.id}
                onPress={() => void handleReminder(item)}
              >
                {remindingId === item.id ? (
                  <ActivityIndicator color={COLORS.primary} />
                ) : (
                  <Text style={styles.reminderText}>Remind Me</Text>
                )}
              </Pressable>
            ) : null}

            {canManage && reminderSet ? (
              <Pressable
                style={({ pressed }) => [
                  styles.cancelReminderButton,
                  pressed && styles.pressed,
                  cancellingReminderId === item.id && styles.disabled,
                ]}
                disabled={cancellingReminderId === item.id}
                onPress={() => void handleCancelReminder(item)}
              >
                {cancellingReminderId === item.id ? (
                  <ActivityIndicator color={COLORS.danger} />
                ) : (
                  <Text style={styles.cancelReminderText}>
                    Cancel Reminder
                  </Text>
                )}
              </Pressable>
            ) : null}

            {canManage ? (
              <Pressable
                style={({ pressed }) => [
                  styles.cancelButton,
                  pressed && styles.pressed,
                  cancellingId === item.id && styles.disabled,
                ]}
                disabled={cancellingId === item.id}
                onPress={() => handleCancel(item)}
              >
                {cancellingId === item.id ? (
                  <ActivityIndicator color={COLORS.danger} />
                ) : (
                  <Text style={styles.cancelText}>Cancel Booking</Text>
                )}
              </Pressable>
            ) : null}
          </>
        ) : (
          <Text style={styles.selectionHint}>
            {isSelected ? 'Selected' : 'Tap to select'}
          </Text>
        )}
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerTitleArea}>
            <Text style={styles.title}>My Bookings</Text>
            <Text style={styles.subtitle}>
              View and manage your tutoring reservations.
            </Text>
          </View>

          <Pressable
            onPress={handleToggleSelectionMode}
            style={({ pressed }) => [
              styles.selectButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.selectButtonText}>
              {selectionMode ? 'Cancel' : 'Select'}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.filters}>
        {FILTERS.map((item) => (
          <Pressable
            key={item}
            onPress={() => setFilter(item)}
            style={[
              styles.filterButton,
              filter === item && styles.activeFilter,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                filter === item && styles.activeFilterText,
              ]}
            >
              {item}
            </Text>
          </Pressable>
        ))}
      </View>

      {selectionMode ? (
        <View style={styles.selectionToolbar}>
          <View>
            <Text style={styles.selectedCount}>
              {selectedIds.size} selected
            </Text>
            <Text style={styles.selectionDescription}>
              Select bookings you want to hide.
            </Text>
          </View>

          <Pressable
            onPress={handleSelectAll}
            disabled={visibleBookings.length === 0}
            style={({ pressed }) => [
              styles.selectAllButton,
              pressed && styles.pressed,
              visibleBookings.length === 0 && styles.disabled,
            ]}
          >
            <Text style={styles.selectAllText}>
              {allVisibleSelected ? 'Clear All' : 'Select All'}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {selectionMode ? (
        <Pressable
          onPress={handleHideSelected}
          disabled={selectedIds.size === 0 || hidingSelected}
          style={({ pressed }) => [
            styles.deleteSelectedButton,
            pressed && styles.pressed,
            (selectedIds.size === 0 || hidingSelected) && styles.disabled,
          ]}
        >
          {hidingSelected ? (
            <ActivityIndicator color={COLORS.surface} />
          ) : (
            <Text style={styles.deleteSelectedText}>
              Delete Selected ({selectedIds.size})
            </Text>
          )}
        </Pressable>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.emptySubtitle}>Loading your bookings...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>Unable to load bookings</Text>
          <Text style={styles.emptySubtitle}>{error}</Text>
          <Pressable
            style={styles.retryButton}
            onPress={() => void loadBookings()}
          >
            <Text style={styles.retryText}>Try Again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={visibleBookings}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderBooking}
          extraData={{ selectionMode, selectedIds }}
          contentContainerStyle={[
            styles.listContent,
            visibleBookings.length === 0 && styles.emptyList,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadBookings(true)}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <View style={styles.emptyIcon}>
                <Text style={styles.emptyIconText}>?</Text>
              </View>
              <Text style={styles.emptyTitle}>No bookings yet</Text>
              <Text style={styles.emptySubtitle}>
                {filter === 'All'
                  ? 'Book a tutoring session to get started.'
                  : `You have no ${filter.toLowerCase()} bookings.`}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  headerTitleArea: {
    flex: 1,
  },
  title: {
    color: COLORS.primaryDark,
    fontSize: 27,
    fontWeight: '900',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 5,
  },
  selectButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  selectButtonText: {
    color: COLORS.surface,
    fontSize: 12,
    fontWeight: '800',
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    gap: 8,
  },
  filterButton: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.full,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  activeFilter: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  activeFilterText: {
    color: COLORS.surface,
  },
  selectionToolbar: {
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  selectedCount: {
    color: COLORS.primaryDark,
    fontSize: 14,
    fontWeight: '800',
  },
  selectionDescription: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 3,
  },
  selectAllButton: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  selectAllText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  deleteSelectedButton: {
    backgroundColor: COLORS.danger,
    borderRadius: RADIUS.md,
    padding: 13,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteSelectedText: {
    color: COLORS.surface,
    fontSize: 13,
    fontWeight: '800',
  },
  listContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  emptyList: {
    flexGrow: 1,
  },
  bookingCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  selectedCard: {
    borderColor: COLORS.primary,
    borderWidth: 2,
    backgroundColor: '#F0F8F6',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  checkboxTouch: {
    paddingTop: 2,
    paddingRight: 3,
  },
  checkbox: {
    width: 23,
    height: 23,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkboxTick: {
    color: COLORS.surface,
    fontSize: 15,
    fontWeight: '900',
    lineHeight: 18,
  },
  cardHeading: {
    flex: 1,
  },
  subject: {
    color: COLORS.primaryDark,
    fontSize: 16,
    fontWeight: '800',
  },
  tutor: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  statusBadge: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pendingBadge: {
    backgroundColor: '#FEF3C7',
  },
  confirmedBadge: {
    backgroundColor: '#DBEAFE',
  },
  completedBadge: {
    backgroundColor: '#DCFCE7',
  },
  statusText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '800',
  },
  detail: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 8,
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.md,
  },
  topicLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  topic: {
    color: COLORS.text,
    fontSize: 13,
    marginTop: 4,
  },
  studentId: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 8,
  },
  checkedIn: {
    color: COLORS.success,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 10,
  },
  selectionHint: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: SPACING.md,
  },
  bookAgainButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    padding: 12,
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  bookAgainText: {
    color: COLORS.surface,
    fontSize: 13,
    fontWeight: '800',
  },
  checkInButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    padding: 12,
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  reminderButton: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.md,
    padding: 12,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  reminderText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  cancelReminderButton: {
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: RADIUS.md,
    padding: 12,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  cancelReminderText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '800',
  },
  actionButtonText: {
    color: COLORS.surface,
    fontSize: 12,
    fontWeight: '800',
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: RADIUS.md,
    padding: 11,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  cancelText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.5,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: RADIUS.xl,
    backgroundColor: '#E4F1EE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  emptyIconText: {
    color: COLORS.primary,
    fontSize: 32,
    fontWeight: '800',
  },
  emptyTitle: {
    color: COLORS.primaryDark,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: 22,
    paddingVertical: 11,
    marginTop: SPACING.md,
  },
  retryText: {
    color: COLORS.surface,
    fontWeight: '800',
  },
});
