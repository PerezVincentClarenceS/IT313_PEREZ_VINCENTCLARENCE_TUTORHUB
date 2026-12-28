import { ScrollView, Pressable, StyleSheet, Text, View } from 'react-native';

import { sessions } from '../data/sessions';
import { useRecentlyViewedStore } from '../stores/recentlyViewedStore';
import { useTheme } from '../context/ThemeContext';
import { RADIUS, SPACING } from '../theme';

type Props = {
  onSessionPress: (sessionId: number) => void;
};

export default function RecentlyViewedSessions({
  onSessionPress,
}: Props) {
  const { colors } = useTheme();
  const recentlyViewedIds = useRecentlyViewedStore(
    (state) => state.recentlyViewedIds,
  );

  const recentlyViewedSessions = recentlyViewedIds
    .map((id) => sessions.find((session) => session.id === id))
    .filter((session) => session !== undefined);

  if (recentlyViewedSessions.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.heading}>
        <Text style={[styles.title, { color: colors.text }]}>
          Recently Viewed Sessions
        </Text>
        <Text style={[styles.count, { color: colors.textSecondary }]}>
          {recentlyViewedSessions.length} recent
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
      >
        {recentlyViewedSessions.map((session) => (
          <Pressable
            key={session.id}
            onPress={() => onSessionPress(session.id)}
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.subjectIcon,
                { backgroundColor: session.color },
              ]}
            >
              <Text style={styles.subjectInitial}>
                {session.subject.charAt(0)}
              </Text>
            </View>

            <Text
              numberOfLines={1}
              style={[styles.subject, { color: colors.text }]}
            >
              {session.subject}
            </Text>

            <Text
              numberOfLines={1}
              style={[styles.tutor, { color: colors.textSecondary }]}
            >
              {session.tutor}
            </Text>

            <Text
              numberOfLines={1}
              style={[styles.schedule, { color: colors.primary }]}
            >
              {session.day} · {session.start_time}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.lg,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm + 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  count: {
    fontSize: 11,
    fontWeight: '600',
  },
  list: {
    gap: SPACING.sm,
    paddingBottom: 3,
  },
  card: {
    width: 155,
    padding: SPACING.md,
    borderWidth: 1,
    borderRadius: RADIUS.md,
  },
  subjectIcon: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  subjectInitial: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  subject: {
    fontSize: 13,
    fontWeight: '800',
  },
  tutor: {
    fontSize: 11,
    marginTop: 5,
  },
  schedule: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 8,
  },
});
