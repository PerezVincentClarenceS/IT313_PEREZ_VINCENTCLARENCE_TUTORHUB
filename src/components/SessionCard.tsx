import {
  TouchableOpacity,
  Pressable,
  StyleSheet,
  Text,
  View,
  Platform,
} from 'react-native';

import type { TutorSession } from '../types/tutoring';
import { useTheme } from '../context/ThemeContext';
import { RADIUS, SPACING, type ThemeColors } from '../theme';
import { useFavoritesStore } from '../stores/favoritesStore';

type SessionCardProps = {
  session: TutorSession;
  remainingSeats?: number;
  isFull?: boolean;
  onPress: (sessionId: number) => void;
};

export default function SessionCard({
  session,
  remainingSeats = session.seats,
  isFull = false,
  onPress,
}: SessionCardProps) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const isFavorite = useFavoritesStore((state) =>
    state.favoriteIds.includes(session.id),
  );

  const toggleFavorite = useFavoritesStore(
    (state) => state.toggleFavorite,
  );

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={() => onPress(session.id)}
      accessibilityRole="button"
      accessibilityLabel={`View ${session.subject} session details`}
      style={styles.card}
    >
      <View style={styles.topRow}>
        <View
          style={[
            styles.subjectMarker,
            { backgroundColor: session.color },
          ]}
        />

        <View style={styles.titleContainer}>
          <Text style={styles.subject}>{session.subject}</Text>
          <Text style={styles.category}>{session.category}</Text>
        </View>

        <View style={styles.rightActions}>
          <Pressable
            onPress={(event) => {
              event.stopPropagation();
              toggleFavorite(session.id);
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={
              isFavorite
                ? `Remove ${session.tutor} from favorites`
                : `Add ${session.tutor} to favorites`
            }
            style={styles.favoriteButton}
          >
            <Text
              style={[
                styles.heart,
                isFavorite && styles.heartActive,
              ]}
            >
              {isFavorite ? '♥' : '♡'}
            </Text>
          </Pressable>

          <View
            style={[
              styles.seatsBadge,
              isFull && styles.fullBadge,
            ]}
          >
            <Text
              style={[
                styles.seatsText,
                isFull && styles.fullText,
              ]}
            >
              {isFull ? 'FULL' : `${remainingSeats} seats left`}
            </Text>
          </View>
        </View>
      </View>

      <Text style={styles.description} numberOfLines={2}>
        {session.description}
      </Text>

      <View style={styles.details}>
        <Text style={styles.detailText}>
          Tutor: {session.tutor}
        </Text>

        <Text style={styles.detailText}>
          {session.day} · {session.start_time}–{session.end_time}
        </Text>

        <Text style={styles.detailText}>
          Room: {session.room}
        </Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerLabel}>PEER TUTORING</Text>
        <Text style={styles.actionText}>View Session →</Text>
      </View>
    </TouchableOpacity>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      padding: SPACING.md + 2,
      marginBottom: SPACING.md - 2,
      borderWidth: 1,
      borderColor: colors.border,
      ...Platform.select({
        ios: {
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.08,
          shadowRadius: 10,
        },
        android: {
          elevation: 3,
        },
        default: {},
      }),
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    subjectMarker: {
      width: 5,
      height: 42,
      borderRadius: RADIUS.sm - 3,
      marginRight: SPACING.sm + 4,
    },
    titleContainer: {
      flex: 1,
    },
    subject: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
    },
    category: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: '600',
      marginTop: 4,
    },
    rightActions: {
      alignItems: 'center',
      gap: 8,
    },
    favoriteButton: {
      minWidth: 34,
      minHeight: 30,
      alignItems: 'center',
      justifyContent: 'center',
    },
    heart: {
      color: colors.textSecondary,
      fontSize: 25,
      lineHeight: 29,
    },
    heartActive: {
      color: '#E05272',
    },
    seatsBadge: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: RADIUS.full,
    },
    fullBadge: {
      backgroundColor: '#FCE8E8',
      borderColor: '#E05252',
    },
    seatsText: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: '700',
    },
    fullText: {
      color: '#C62828',
    },
    description: {
      color: colors.textSecondary,
      fontSize: 13,
      lineHeight: 19,
      marginTop: SPACING.sm + 6,
    },
    details: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      marginTop: SPACING.sm + 6,
      paddingTop: SPACING.sm + 4,
      gap: 7,
    },
    detailText: {
      color: colors.textSecondary,
      fontSize: 12,
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: SPACING.md,
    },
    footerLabel: {
      color: colors.textSecondary,
      fontSize: 10,
      fontWeight: '700',
      letterSpacing: 1,
    },
    actionText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: '700',
    },
  });
}
