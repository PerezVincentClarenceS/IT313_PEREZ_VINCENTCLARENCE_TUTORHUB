
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { SPACING, RADIUS, type ThemeColors } from '../theme';

export default function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [isRegistering, setIsRegistering] = useState(false);
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      Alert.alert('Missing information', 'Please enter your email and password.');
      return;
    }

    if (isRegistering) {
      if (!fullName.trim()) {
        Alert.alert('Missing name', 'Please enter your full name.');
        return;
      }

      if (!/^\d{10}$/.test(studentId.trim())) {
        Alert.alert('Invalid Student ID', 'Student ID must contain exactly 10 digits.');
        return;
      }

      if (password.length < 6) {
        Alert.alert('Weak password', 'Password must contain at least 6 characters.');
        return;
      }

      if (password !== confirmPassword) {
        Alert.alert('Password mismatch', 'Your passwords do not match.');
        return;
      }
    }

    setLoading(true);

    try {
      if (isRegistering) {
        const result = await signUp(
          cleanEmail,
          password,
          fullName.trim(),
          studentId.trim(),
        );

        if (result.error) {
          Alert.alert('Registration failed', result.error);
          return;
        }

        Alert.alert(
          'Registration successful',
          result.needsEmailConfirmation
            ? 'Please check your email and confirm your account before logging in.'
            : 'Your account has been created successfully.',
        );

        setIsRegistering(false);
        setPassword('');
        setConfirmPassword('');
      } else {
        const result = await signIn(cleanEmail, password);

        if (result.error) {
          Alert.alert('Login failed', result.error);
        }
      }
    } catch (error) {
      Alert.alert(
        'Something went wrong',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.logo}>TutorHub</Text>
          <Text style={styles.subtitle}>Learn together. Grow together.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>
            {isRegistering ? 'Create Account' : 'Welcome Back'}
          </Text>

          <Text style={styles.description}>
            {isRegistering
              ? 'Register as a student to start booking tutoring sessions.'
              : 'Sign in to continue to your tutoring sessions.'}
          </Text>

          {isRegistering && (
            <>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your full name"
                placeholderTextColor={colors.textSecondary}
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
              />

              <Text style={styles.label}>Student ID</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your 10-digit Student ID"
                placeholderTextColor={colors.textSecondary}
                value={studentId}
                onChangeText={(value) =>
                  setStudentId(value.replace(/\D/g, '').slice(0, 10))
                }
                keyboardType="number-pad"
                maxLength={10}
              />

              <Text style={styles.helper}>
                Your Student ID will automatically be used when booking sessions.
              </Text>
            </>
          )}

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your email"
            placeholderTextColor={colors.textSecondary}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your password"
            placeholderTextColor={colors.textSecondary}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
          />

          {isRegistering && (
            <>
              <Text style={styles.label}>Confirm Password</Text>
              <TextInput
                style={styles.input}
                placeholder="Confirm your password"
                placeholderTextColor={colors.textSecondary}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                autoCapitalize="none"
              />
            </>
          )}

          <TouchableOpacity
            style={[styles.submitButton, loading && styles.disabledButton]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>
                {isRegistering ? 'Create Account' : 'Sign In'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.switchButton}
            onPress={() => {
              setIsRegistering(!isRegistering);
              setPassword('');
              setConfirmPassword('');
            }}
            disabled={loading}
          >
            <Text style={styles.switchText}>
              {isRegistering
                ? 'Already have an account? Sign In'
                : "Don't have an account? Register"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      flexGrow: 1,
      justifyContent: 'center',
      padding: SPACING.lg,
    },
    header: {
      alignItems: 'center',
      marginBottom: SPACING.xl,
    },
    logo: {
      color: colors.primary,
      fontSize: 36,
      fontWeight: '800',
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: 14,
      marginTop: SPACING.xs,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.xl,
      padding: SPACING.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    title: {
      color: colors.text,
      fontSize: 26,
      fontWeight: '800',
    },
    description: {
      color: colors.textSecondary,
      fontSize: 14,
      lineHeight: 21,
      marginTop: SPACING.sm,
      marginBottom: SPACING.lg,
    },
    label: {
      color: colors.text,
      fontWeight: '600',
      fontSize: 14,
      marginBottom: SPACING.xs,
      marginTop: SPACING.sm,
    },
    input: {
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: RADIUS.md,
      paddingHorizontal: SPACING.md,
      paddingVertical: 14,
      color: colors.text,
      fontSize: 15,
    },
    helper: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: SPACING.xs,
    },
    submitButton: {
      backgroundColor: colors.primary,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
      alignItems: 'center',
      marginTop: SPACING.lg,
    },
    disabledButton: {
      opacity: 0.6,
    },
    submitText: {
      color: '#FFFFFF',
      fontWeight: '700',
      fontSize: 16,
    },
    switchButton: {
      alignItems: 'center',
      marginTop: SPACING.lg,
    },
    switchText: {
      color: colors.primary,
      fontWeight: '600',
      fontSize: 14,
    },
  });
}
