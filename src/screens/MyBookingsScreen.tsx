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
import { useFocusEffect } from '@react-navigation/native';

import { COLORS, RADIUS, SPACING } from '../theme';
import { useAuth } from '../context/AuthContext';
import { cancelBooking, getMyBookings } from '../services/bookingsApi';
import { sessions } from '../data/sessions';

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
};

const FILTERS: BookingStatus[] = [
  'All',
  'Pending',
  'Confirmed',
  'Completed',
];

export default function MyBookingsScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [filter, setFilter] = useState<BookingStatus>('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState<number | null>(null);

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

  const visibleBookings = bookings.filter((booking) =>
    filter === 'All' || booking.status === filter,
  );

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
              setBookings((current) =>
                current.filter((item) => item.id !== booking.id),
              );
              Alert.alert('Booking cancelled', 'Your booking has been cancelled.');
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
    const canCancel =
      item.status === 'Pending' || item.status === 'Confirmed';

    return (
      <View style={styles.bookingCard}>
        <View style={styles.cardTop}>
          <View style={styles.cardHeading}>
            <Text style={styles.subject}>
              {sessionInfo?.subject ?? 'Tutoring Session'}
            </Text>
            <Text style={styles.tutor}>
              {sessionInfo ? `Tutor: ${sessionInfo.tutor}` : 'Session details unavailable'}
            </Text>
          </View>
          <View style={[
            styles.statusBadge,
            item.status === 'Completed' ? styles.completedBadge :
            item.status === 'Confirmed' ? styles.confirmedBadge :
            styles.pendingBadge,
          ]}>
            <Text style={styles.statusText}>{item.status}</Text>
          </View>
        </View>

        {sessionInfo ? (
          <>
            <Text style={styles.detail}>
              {sessionInfo.day} · {sessionInfo.start_time} - {sessionInfo.end_time}
            </Text>
            <Text style={styles.detail}>{sessionInfo.room}</Text>
          </>
        ) : null}

        <View style={styles.separator} />
        <Text style={styles.topicLabel}>Learning topic</Text>
        <Text style={styles.topic}>{item.topic}</Text>
        <Text style={styles.studentId}>Student ID: {item.student_id}</Text>

        {item.checked_in ? (
          <Text style={styles.checkedIn}>? Checked in</Text>
        ) : null}

        {canCancel ? (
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
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Bookings</Text>
        <Text style={styles.subtitle}>
          View and manage your tutoring reservations.
        </Text>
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
            <Text style={[
              styles.filterText,
              filter === item && styles.activeFilterText,
            ]}>
              {item}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.emptySubtitle}>Loading your bookings...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>Unable to load bookings</Text>
          <Text style={styles.emptySubtitle}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={() => void loadBookings()}>
            <Text style={styles.retryText}>Try Again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={visibleBookings}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderBooking}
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
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg },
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
  activeFilterText: { color: COLORS.surface },
  listContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  emptyList: { flexGrow: 1 },
  bookingCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  cardHeading: { flex: 1 },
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
  pendingBadge: { backgroundColor: '#FEF3C7' },
  confirmedBadge: { backgroundColor: '#DBEAFE' },
  completedBadge: { backgroundColor: '#DCFCE7' },
  statusText: { color: COLORS.text, fontSize: 10, fontWeight: '800' },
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
  cancelButton: {
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: RADIUS.md,
    padding: 11,
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  cancelText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.5 },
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
