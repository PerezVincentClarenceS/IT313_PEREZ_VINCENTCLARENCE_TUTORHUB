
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
import type { Category } from '../types/tutoring';
import type { AppTabParamList } from '../navigation/AppTabs';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS, SPACING, RADIUS } from '../theme';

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

export default function SessionsScreen() {
  const navigation = useNavigation<SessionsNavigationProp>();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<Category | 'All'>('All');
  const [refreshing, setRefreshing] = useState(false);

  const filteredSessions = useMemo(
    () => filterSessions(sessions, search, selectedCategory),
    [search, selectedCategory],
  );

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
        placeholderTextColor={COLORS.textSecondary}
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
        clearButtonMode="while-editing"
      />

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Explore Categories</Text>

        <Pressable onPress={clearFilters} hitSlop={8}>
          <Text style={styles.clearText}>Clear filters</Text>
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

      <View style={styles.resultsHeader}>
        <Text style={styles.sectionTitle}>Available Sessions</Text>
        <Text style={styles.resultCount}>
          {filteredSessions.length} found
        </Text>
      </View>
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
            <Text style={styles.emptyTitle}>No sessions found</Text>
            <Text style={styles.emptyMessage}>
              Try another keyword or category.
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
            tintColor={COLORS.primary}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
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
    color: COLORS.primary,
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  tagline: {
    color: COLORS.textSecondary,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.3,
    marginTop: 3,
  },
  headerBadge: {
    backgroundColor: '#E4F1EE',
    paddingHorizontal: 13,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
  },
  headerBadgeText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  intro: {
    marginBottom: SPACING.md + 4,
  },
  greeting: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: '800',
    lineHeight: 30,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },
  searchInput: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md + 2,
    paddingHorizontal: SPACING.md,
    paddingVertical: 14,
    fontSize: 14,
    color: COLORS.text,
    marginBottom: SPACING.lg - 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm + 4,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  clearText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  categoryList: {
    gap: SPACING.sm,
    paddingBottom: SPACING.lg - 1,
  },
  categoryChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
  },
  categoryChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  categoryTextSelected: {
    color: COLORS.surface,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md - 2,
  },
  resultCount: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl + 13,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '700',
  },
  emptyMessage: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 7,
  },
});
