import { useEffect } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { sessions } from '../data/sessions';
import type { TutorSession } from '../types/tutoring';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useTheme } from '../context/ThemeContext';
import { useRecentlyViewedStore } from '../stores/recentlyViewedStore';
import { RADIUS, SPACING, type ThemeColors } from '../theme';

type DetailsRoute = RouteProp<RootStackParamList, 'SessionDetails'>;

export default function SessionDetailsScreen() {
  const route = useRoute<DetailsRoute>();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const { colors } = useTheme();
  const styles = createStyles(colors);

  const addRecentlyViewed = useRecentlyViewedStore(
    (state) => state.addRecentlyViewed,
  );

  const session: TutorSession | undefined = sessions.find(
    (item) => item.id === route.params.sessionId,
  );

  useEffect(() => {
    if (session) {
      addRecentlyViewed(session.id);
    }
  }, [session?.id, addRecentlyViewed]);

  if (!session) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.notFound}>Session not found.</Text>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>Go Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹  Back to Sessions</Text>
        </Pressable>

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

        <Text style={styles.category}>
          {session.category.toUpperCase()}
        </Text>

        <Text style={styles.title}>{session.subject}</Text>

        <Text style={styles.description}>
          {session.description}
        </Text>

        <View style={styles.infoCard}>
          <InfoRow label="Tutor" value={session.tutor} colors={colors} />
          <InfoRow
            label="Schedule"
            value={`${session.day}, ${session.start_time} - ${session.end_time}`}
            colors={colors}
          />
          <InfoRow label="Room" value={session.room} colors={colors} />
          <InfoRow
            label="Available seats"
            value={`${session.seats} seats`}
            colors={colors}
            isLast
          />
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.bookButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={() =>
            navigation.navigate('BookSession', {
              sessionId: session.id,
            })
          }
        >
          <Text style={styles.bookButtonText}>
            Book This Session
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({
  label,
  value,
  colors,
  isLast = false,
}: {
  label: string;
  value: string;
  colors: ThemeColors;
  isLast?: boolean;
}) {
  return (
    <View
      style={[
        stylesInfo.infoRow,
        { borderBottomColor: colors.border },
        isLast && stylesInfo.lastRow,
      ]}
    >
      <Text style={[stylesInfo.infoLabel, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <Text style={[stylesInfo.infoValue, { color: colors.text }]}>
        {value}
      </Text>
    </View>
  );
}

const stylesInfo = StyleSheet.create({
  infoRow: {
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 5,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
  },
});

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: SPACING.lg - 2,
      paddingBottom: SPACING.xxl + 8,
    },
    backButton: {
      marginBottom: SPACING.lg + 4,
      alignSelf: 'flex-start',
    },
    backText: {
      color: colors.primary,
      fontSize: 14,
      fontWeight: '700',
    },
    subjectIcon: {
      width: 68,
      height: 68,
      borderRadius: RADIUS.lg + 2,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: SPACING.md + 4,
    },
    subjectInitial: {
      color: '#FFFFFF',
      fontSize: 30,
      fontWeight: '800',
    },
    category: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 1.2,
    },
    title: {
      color: colors.primaryDark,
      fontSize: 27,
      fontWeight: '800',
      marginTop: SPACING.xs + 4,
    },
    description: {
      color: colors.textSecondary,
      fontSize: 14,
      lineHeight: 22,
      marginTop: SPACING.sm + 4,
    },
    infoCard: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      padding: SPACING.md + 2,
      marginTop: SPACING.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    bookButton: {
      backgroundColor: colors.primary,
      paddingVertical: SPACING.md,
      alignItems: 'center',
      marginTop: SPACING.lg,
      borderRadius: RADIUS.md,
    },
    buttonPressed: {
      opacity: 0.85,
    },
    bookButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '800',
    },
    notFound: {
      color: colors.text,
      textAlign: 'center',
      marginTop: 50,
      fontSize: 18,
      fontWeight: '700',
    },
  });
}
