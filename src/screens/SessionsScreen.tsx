import { useMemo, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  FlatList,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import SessionCard from '../components/SessionCard';
import RecentlyViewedSessions from '../components/RecentlyViewedSessions';
import { sessions } from '../data/sessions';
import { filterSessions } from '../utils/filterSessions';
import { sortSessions, type SessionSortOption } from '../utils/sortSessions';
import type { Category } from '../types/tutoring';
import type { AppTabParamList } from '../navigation/AppTabs';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useTheme } from '../context/ThemeContext';
import { useFavoritesStore } from '../stores/favoritesStore';
import useSessionAvailability from '../hooks/useSessionAvailability';
import { SPACING, RADIUS, type ThemeColors } from '../theme';

type SessionsNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<AppTabParamList, 'Sessions'>,
  NativeStackNavigationProp<RootStackParamList>
>;

type AvailabilityFilter = 'All Sessions' | 'Available' | 'Full';

const categories: (Category | 'All')[] = [
  'All',
  'Programming',
  'Math',
  'Science',
  'Languages',
  'Business',
];

const availabilityOptions: AvailabilityFilter[] = [
  'All Sessions',
  'Available',
  'Full',
];

const sortOptions: { label: string; value: SessionSortOption }[] = [
  { label: 'Day & Time', value: 'schedule' },
  { label: 'Most Seats', value: 'seats' },
  { label: 'Subject A-Z', value: 'subject' },
];

export default function SessionsScreen() {
  const navigation = useNavigation<SessionsNavigationProp>();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const availability = useSessionAvailability();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<Category | 'All'>('All');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SessionSortOption>('schedule');
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>('All Sessions');
  const [refreshing, setRefreshing] = useState(false);

  const favoriteIds = useFavoritesStore((state) => state.favoriteIds);

  const filteredSessions = useMemo(() => {
    const bookingCounts = new Map(
      (availability.data ?? []).map((item) => [
        item.session_id,
        item.active_bookings,
      ]),
    );

    const availabilityResults = sessions.filter((session) => {
      const activeBookings = bookingCounts.get(session.id) ?? 0;
      const remainingSeats = Math.max(
        0,
        session.seats - activeBookings,
      );
      const isFull = remainingSeats === 0;

      if (availabilityFilter === 'Available') return !isFull;
      if (availabilityFilter === 'Full') return isFull;

      return true;
    });

    const results = filterSessions(
      availabilityResults,
      search,
      selectedCategory,
    );

    const favoriteResults = showFavoritesOnly
      ? results.filter((session) => favoriteIds.includes(session.id))
      : results;

    return sortSessions(favoriteResults, sortBy);
  }, [
    availability.data,
    availabilityFilter,
    search,
    selectedCategory,
    showFavoritesOnly,
    favoriteIds,
    sortBy,
  ]);

  const handleSessionPress = (sessionId: number) => {
    const rootNavigation =
      navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();

    if (!rootNavigation) {
      console.warn('Parent Stack Navigator was not found.');
      return;
    }

    rootNavigation.navigate('SessionDetails', { sessionId });
  };

  const handleRefresh = async () => {
    setRefreshing(true);

    try {
      await Promise.all([
        availability.refetch(),
        availability.refetchMyBookings?.(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setSelectedCategory('All');
    setShowFavoritesOnly(false);
    setSortBy('schedule');
    setAvailabilityFilter('All Sessions');
  };

  const renderHeader = () => (
    <View>
      <View style={styles.brandHeader}>
        <View>
          <Text style={styles.brandName}>TutorHub</Text>
          <Text style={styles.tagline}>
            LEARN TOGETHER. GROW TOGETHER.
          </Text>
        </View>

        <View style={styles.headerBadge}>
          <Text style={styles.headerBadgeText}>STUDENT</Text>
        </View>
      </View>

      <View style={styles.intro}>
        <Text style={styles.greeting}>
          Find your next learning session
        </Text>
        <Text style={styles.subtitle}>
          Connect with fellow students and learn something new.
        </Text>
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder="Search subject or tutor..."
        placeholderTextColor={colors.textSecondary}
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
        clearButtonMode="while-editing"
      />

      <RecentlyViewedSessions onSessionPress={handleSessionPress} />

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Explore Categories</Text>
        <Pressable onPress={clearFilters} hitSlop={8}>
          <Text style={styles.clearText}>Reset filters</Text>
        </Pressable>
      </View>

      <FlatList
        horizontal
        data={categories}
        keyExtractor={(item) => item}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryList}
        renderItem={({ item }) => {
          const isSelected = selectedCategory === item;

          return (
            <Pressable
              onPress={() => setSelectedCategory(item)}
              style={[
                styles.categoryChip,
                isSelected && styles.categoryChipSelected,
              ]}
            >
              <Text
                style={[
                  styles.categoryText,
                  isSelected && styles.categoryTextSelected,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          );
        }}
      />

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Seat Availability</Text>
      </View>

      <View style={styles.availabilityOptions}>
        {availabilityOptions.map((option) => {
          const isSelected = availabilityFilter === option;

          return (
            <Pressable
              key={option}
              onPress={() => setAvailabilityFilter(option)}
              style={[
                styles.availabilityChip,
                isSelected && styles.availabilityChipSelected,
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
            >
              <Text
                style={[
                  styles.availabilityText,
                  isSelected && styles.availabilityTextSelected,
                ]}
              >
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {availability.isLoading && (
        <Text style={styles.updateMessage}>
          Checking live seat availability...
        </Text>
      )}

      {availability.isError && (
        <Text style={styles.errorMessage}>
          Unable to update seat availability. Showing the latest cached data.
        </Text>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Sort Sessions</Text>
      </View>

      <View style={styles.sortOptions}>
        {sortOptions.map((option) => {
          const isSelected = sortBy === option.value;

          return (
            <Pressable
              key={option.value}
              onPress={() => setSortBy(option.value)}
              style={[
                styles.sortChip,
                isSelected && styles.sortChipSelected,
              ]}
            >
              <Text
                style={[
                  styles.sortText,
                  isSelected && styles.sortTextSelected,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.resultsHeader}>
        <Text style={styles.sectionTitle}>Available Sessions</Text>
        <Text style={styles.resultCount}>
          {filteredSessions.length} found
        </Text>
      </View>

      <Pressable
        onPress={() => setShowFavoritesOnly((current) => !current)}
        style={[
          styles.favoritesFilter,
          showFavoritesOnly && styles.favoritesFilterSelected,
        ]}
        accessibilityRole="button"
        accessibilityLabel={
          showFavoritesOnly
            ? 'Show all sessions'
            : 'Show favorite sessions only'
        }
      >
        <Text
          style={[
            styles.favoritesFilterText,
            showFavoritesOnly && styles.favoritesFilterTextSelected,
          ]}
        >
          {showFavoritesOnly ? 'Showing Favorites' : 'Favorites Only'}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <FlatList
        data={filteredSessions}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => {
          const seatInfo = availability.getAvailability(
            item.id,
            item.seats,
          );

          return (
            <SessionCard
              session={item}
              remainingSeats={seatInfo.remainingSeats}
              isFull={seatInfo.isFull}
              isBooked={availability.isBooked(item.id)}
              onPress={handleSessionPress}
            />
          );
        }}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>
              {availabilityFilter === 'Full'
                ? 'No full sessions found'
                : showFavoritesOnly
                  ? 'No favorite sessions yet'
                  : 'No sessions found'}
            </Text>
            <Text style={styles.emptyMessage}>
              {availabilityFilter === 'Full'
                ? 'There are currently no sessions with all seats taken.'
                : showFavoritesOnly
                  ? 'Tap the heart on a session to add it to your favorites.'
                  : 'Try another keyword or category.'}
            </Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      />
    </SafeAreaView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    listContent: {
      paddingHorizontal: SPACING.lg - 4,
      paddingBottom: SPACING.lg + 6,
      flexGrow: 1,
    },
    brandHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: SPACING.md + 2,
      paddingBottom: SPACING.lg - 2,
    },
    brandName: {
      color: colors.primary,
      fontSize: 27,
      fontWeight: '800',
      letterSpacing: -0.8,
    },
    tagline: {
      color: colors.textSecondary,
      fontSize: 9,
      fontWeight: '700',
      letterSpacing: 1.3,
      marginTop: 3,
    },
    headerBadge: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 13,
      paddingVertical: SPACING.sm,
      borderRadius: RADIUS.full,
    },
    headerBadgeText: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.7,
    },
    intro: {
      marginBottom: SPACING.md + 4,
    },
    greeting: {
      color: colors.text,
      fontSize: 23,
      fontWeight: '800',
      lineHeight: 30,
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: 13,
      lineHeight: 20,
      marginTop: 7,
    },
    searchInput: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.md + 2,
      paddingHorizontal: SPACING.md,
      paddingVertical: 14,
      fontSize: 14,
      color: colors.text,
      marginBottom: SPACING.lg - 1,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: SPACING.sm + 4,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '800',
    },
    clearText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: '700',
    },
    categoryList: {
      gap: SPACING.sm,
      paddingBottom: SPACING.lg - 1,
    },
    categoryChip: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 15,
      paddingVertical: 9,
      borderRadius: RADIUS.full,
    },
    categoryChipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    categoryText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },
    categoryTextSelected: {
      color: '#FFFFFF',
    },
    availabilityOptions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: SPACING.sm,
      marginBottom: SPACING.md,
    },
    availabilityChip: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 13,
      paddingVertical: 10,
      borderRadius: RADIUS.full,
    },
    availabilityChipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    availabilityText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '700',
    },
    availabilityTextSelected: {
      color: '#FFFFFF',
    },
    updateMessage: {
      color: colors.textSecondary,
      fontSize: 11,
      marginBottom: SPACING.md,
    },
    errorMessage: {
      color: '#C62828',
      fontSize: 11,
      marginBottom: SPACING.md,
    },
    sortOptions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: SPACING.sm,
      marginBottom: SPACING.lg,
    },
    sortChip: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 13,
      paddingVertical: 9,
      borderRadius: RADIUS.full,
    },
    sortChipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    sortText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '700',
    },
    sortTextSelected: {
      color: '#FFFFFF',
    },
    resultsHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: SPACING.sm,
    },
    resultCount: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },
    favoritesFilter: {
      alignSelf: 'flex-start',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.full,
      paddingHorizontal: 16,
      paddingVertical: 9,
      marginBottom: SPACING.md,
    },
    favoritesFilterSelected: {
      backgroundColor: '#E05272',
      borderColor: '#E05272',
    },
    favoritesFilterText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '700',
    },
    favoritesFilterTextSelected: {
      color: '#FFFFFF',
    },
    emptyContainer: {
      alignItems: 'center',
      paddingVertical: SPACING.xxl + 13,
    },
    emptyTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: '700',
    },
    emptyMessage: {
      color: colors.textSecondary,
      fontSize: 13,
      marginTop: 7,
      textAlign: 'center',
    },
  });
}
