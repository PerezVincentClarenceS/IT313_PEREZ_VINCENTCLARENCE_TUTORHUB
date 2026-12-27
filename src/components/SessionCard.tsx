
import {
  TouchableOpacity,
  StyleSheet,
  Text,
  View,
  Platform,
} from 'react-native';

import type { TutorSession } from '../types/tutoring';
import { COLORS, RADIUS, SPACING } from '../theme';

type SessionCardProps = {
  session: TutorSession;
  onPress: (sessionId: number) => void;
};

export default function SessionCard({
  session,
  onPress,
}: SessionCardProps) {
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

        <View style={styles.seatsBadge}>
          <Text style={styles.seatsText}>
            {session.seats} seats
          </Text>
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

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md + 2,
    marginBottom: SPACING.md - 2,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.primary,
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
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  category: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  seatsBadge: {
    backgroundColor: '#E4F1EE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  seatsText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  description: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: SPACING.sm + 6,
  },
  details: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: SPACING.sm + 6,
    paddingTop: SPACING.sm + 4,
    gap: 7,
  },
  detailText: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  footerLabel: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  actionText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },
});
