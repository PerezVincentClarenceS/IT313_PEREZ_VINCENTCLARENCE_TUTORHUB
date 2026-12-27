
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { sessions } from '../data/sessions';
import { RADIUS, SPACING, type ThemeColors } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { createBooking } from '../services/bookingsApi';
import type { RootStackParamList } from '../navigation/RootNavigator';

export default function BookSessionScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'BookSession'>>();
  const navigation = useNavigation<
    NativeStackNavigationProp<RootStackParamList, 'BookSession'>
  >();

  const { colors } = useTheme();
  const styles = createStyles(colors);

  const { session: authSession } = useAuth();

  const session = sessions.find(
    (item) => item.id === route.params.sessionId,
  );

  const studentId = String(
    authSession?.user?.user_metadata?.student_id ?? '',
  ).trim();

  const [topic, setTopic] = useState('');
  const [topicError, setTopicError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleBooking = async () => {
    if (!authSession?.user?.id) {
      Alert.alert('Sign in required', 'Please sign in before booking.');
      return;
    }

    if (!/^\d{10}$/.test(studentId)) {
      Alert.alert(
        'Student ID not found',
        'Your account does not have a valid Student ID. Please contact the administrator to update your account.',
      );
      return;
    }

    const validTopic = topic.trim().length >= 5;

    setTopicError(
      validTopic ? '' : 'Topic must contain at least 5 characters.',
    );

    if (!validTopic) return;

    setSubmitting(true);

    try {
      await createBooking({
        userId: authSession.user.id,
        sessionId: route.params.sessionId,
        studentId,
        topic: topic.trim(),
      });

      Alert.alert(
        'Booking successful',
        'Your tutoring session has been saved. You can view it in My Bookings.',
        [
          {
            text: 'View My Bookings',
            onPress: () => {
              navigation.popToTop();
              navigation.navigate('MainTabs');
            },
          },
        ],
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to submit your booking. Please try again.';

      Alert.alert('Booking failed', message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!session) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.title}>Session not found.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.eyebrow}>RESERVE YOUR PLACE</Text>
          <Text style={styles.title}>Book a Session</Text>
          <Text style={styles.subtitle}>{session.subject}</Text>

          <View style={styles.sessionCard}>
            <Text style={styles.sessionLabel}>YOUR SELECTED SESSION</Text>
            <Text style={styles.sessionSubject}>{session.subject}</Text>
            <Text style={styles.sessionInfo}>
              {session.day} • {session.start_time} - {session.end_time}
            </Text>
            <Text style={styles.sessionInfo}>{session.room}</Text>
            <Text style={styles.sessionInfo}>Tutor: {session.tutor}</Text>
          </View>

          <Text style={styles.label}>Registered Student ID</Text>
          <View style={styles.studentIdBox}>
            <Text style={styles.studentIdText}>
              {studentId || 'No Student ID found'}
            </Text>
            <Text style={styles.verifiedText}>
              From your registered account
            </Text>
          </View>

          <Text style={styles.label}>What topic do you want to learn?</Text>
          <TextInput
            style={[
              styles.input,
              styles.topicInput,
              topicError ? styles.inputError : null,
            ]}
            placeholder="Example: Understanding the basic concepts"
            placeholderTextColor={colors.textSecondary}
            value={topic}
            onChangeText={(value) => {
              setTopic(value);
              setTopicError('');
            }}
            multiline
            textAlignVertical="top"
          />

          {topicError ? (
            <Text style={styles.errorText}>{topicError}</Text>
          ) : null}

          <Pressable
            style={({ pressed }) => [
              styles.submitButton,
              pressed && styles.buttonPressed,
              submitting && styles.buttonDisabled,
            ]}
            onPress={handleBooking}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>Submit Booking</Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    flex: {
      flex: 1,
    },
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: SPACING.lg - 2,
      paddingBottom: SPACING.xxl + 8,
    },
    eyebrow: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 1.3,
      marginTop: 15,
    },
    title: {
      color: colors.primaryDark,
      fontSize: 27,
      fontWeight: '800',
      marginTop: 9,
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: 14,
      marginTop: 5,
    },
    sessionCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.lg,
      padding: SPACING.md,
      marginTop: SPACING.lg,
      marginBottom: SPACING.lg,
    },
    sessionLabel: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1,
    },
    sessionSubject: {
      color: colors.primaryDark,
      fontSize: 17,
      fontWeight: '800',
      marginTop: 9,
    },
    sessionInfo: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 6,
    },
    label: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700',
      marginBottom: 9,
      marginTop: 14,
    },
    studentIdBox: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.md,
      padding: 14,
    },
    studentIdText: {
      color: colors.primaryDark,
      fontSize: 16,
      fontWeight: '800',
    },
    verifiedText: {
      color: colors.textSecondary,
      fontSize: 11,
      marginTop: 5,
    },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.md,
      paddingHorizontal: 14,
      paddingVertical: 14,
      color: colors.text,
      fontSize: 14,
    },
    topicInput: {
      minHeight: 105,
    },
    inputError: {
      borderColor: colors.danger,
    },
    errorText: {
      color: colors.danger,
      fontSize: 12,
      marginTop: 6,
    },
    submitButton: {
      backgroundColor: colors.primary,
      borderRadius: RADIUS.md,
      paddingVertical: SPACING.md,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 52,
      marginTop: SPACING.lg,
    },
    buttonPressed: {
      opacity: 0.85,
    },
    buttonDisabled: {
      opacity: 0.6,
    },
    submitButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '800',
    },
  });
}
