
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
import { sessions } from '../data/sessions';
import { filterSessions } from '../utils/filterSessions';
import { sortSessions, type SessionSortOption } from '../utils/sortSessions';
import type { Category } from '../types/tutoring';
import type { AppTabParamList } from '../navigation/AppTabs';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useTheme } from '../context/ThemeContext';
import { useFavoritesStore } from '../stores/favoritesStore';
import { SPACING, RADIUS, type ThemeColors } from '../theme';

type SessionsNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<AppTabParamList, 'Sessions'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const categories: (Category | 'All')[] = [
  'All',
  'Programming',
  'Math',
  'Science',
  'Languages',
  'Business',
];

const sortOptions: { label: string; value: SessionSortOption }[] = [
  { label: 'Day & Time', value: 'schedule' },
  { label: 'Most Seats', value: 'seats' },
  { label: 'Subject A–Z', value: 'subject' },
];

export default function SessionsScreen() {
  const navigation = useNavigation<SessionsNavigationProp>();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<Category | 'All'>('All');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SessionSortOption>('schedule');
  const [refreshing, setRefreshing] = useState(false);

  const favoriteIds = useFavoritesStore((state) => state.favoriteIds);

  const filteredSessions = useMemo(() => {
    const results = filterSessions(sessions, search, selectedCategory);

    const favoriteResults = showFavoritesOnly
      ? results.filter((session) => favoriteIds.includes(session.id))
      : results;

    return sortSessions(favoriteResults, sortBy);
  }, [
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

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  };

  const clearFilters = () => {
    setSearch('');
    setSelectedCategory('All');
    setShowFavoritesOnly(false);
    setSortBy('schedule');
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
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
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
        renderItem={({ item }) => (
          <SessionCard
            session={item}
            onPress={handleSessionPress}
          />
        )}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>
              {showFavoritesOnly
                ? 'No favorite sessions yet'
                : 'No sessions found'}
            </Text>
            <Text style={styles.emptyMessage}>
              {showFavoritesOnly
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
