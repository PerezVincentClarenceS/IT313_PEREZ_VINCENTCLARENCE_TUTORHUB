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
import { Ionicons } from '@expo/vector-icons';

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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [fullNameError, setFullNameError] = useState('');
  const [studentIdError, setStudentIdError] = useState('');

  const clearErrors = () => {
    setEmailError('');
    setPasswordError('');
    setConfirmPasswordError('');
    setFullNameError('');
    setStudentIdError('');
  };

  const handleSubmit = async () => {
    clearErrors();

    const cleanEmail = email.trim().toLowerCase();
    let hasError = false;

    if (!cleanEmail) {
      setEmailError('Please enter your email address.');
      hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setEmailError('Please enter a valid email address.');
      hasError = true;
    }

    if (!password) {
      setPasswordError('Please enter your password.');
      hasError = true;
    } else if (isRegistering && password.length < 6) {
      setPasswordError('Password must contain at least 6 characters.');
      hasError = true;
    }

    if (isRegistering) {
      if (!fullName.trim()) {
        setFullNameError('Please enter your full name.');
        hasError = true;
      }

      if (!/^\d{10}$/.test(studentId.trim())) {
        setStudentIdError('Student ID must contain exactly 10 digits.');
        hasError = true;
      }

      if (password !== confirmPassword) {
        setConfirmPasswordError('Your passwords do not match.');
        hasError = true;
      }
    }

    if (hasError) return;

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
        setShowPassword(false);
        setShowConfirmPassword(false);
        clearErrors();
      } else {
        const result = await signIn(cleanEmail, password);

        if (result.error) {
          setPasswordError('Wrong email or password.');
        }
      }
    } catch {
      if (isRegistering) {
        Alert.alert('Registration failed', 'Please try again.');
      } else {
        setPasswordError('Unable to sign in. Please try again.');
      }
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
                style={[styles.input, fullNameError ? styles.inputError : null]}
                placeholder="Enter your full name"
                placeholderTextColor={colors.textSecondary}
                value={fullName}
                onChangeText={(value) => {
                  setFullName(value);
                  setFullNameError('');
                }}
                autoCapitalize="words"
              />
              {fullNameError ? (
                <Text style={styles.errorText}>{fullNameError}</Text>
              ) : null}

              <Text style={styles.label}>Student ID</Text>
              <TextInput
                style={[styles.input, studentIdError ? styles.inputError : null]}
                placeholder="Enter your 10-digit Student ID"
                placeholderTextColor={colors.textSecondary}
                value={studentId}
                onChangeText={(value) => {
                  setStudentId(value.replace(/\D/g, '').slice(0, 10));
                  setStudentIdError('');
                }}
                keyboardType="number-pad"
                maxLength={10}
              />
              {studentIdError ? (
                <Text style={styles.errorText}>{studentIdError}</Text>
              ) : null}

              <Text style={styles.helper}>
                Your Student ID will automatically be used when booking sessions.
              </Text>
            </>
          )}

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={[styles.input, emailError ? styles.inputError : null]}
            placeholder="Enter your email"
            placeholderTextColor={colors.textSecondary}
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              setEmailError('');
              setPasswordError('');
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {emailError ? (
            <Text style={styles.errorText}>{emailError}</Text>
          ) : null}

          <Text style={styles.label}>Password</Text>
          <View
            style={[
              styles.passwordContainer,
              passwordError ? styles.inputError : null,
            ]}
          >
            <TextInput
              style={styles.passwordInput}
              placeholder="Enter your password"
              placeholderTextColor={colors.textSecondary}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setPasswordError('');
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setShowPassword((previous) => !previous)}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={22}
                color={colors.textSecondary}
              />
            </TouchableOpacity>
          </View>
          {passwordError ? (
            <Text style={styles.errorText}>{passwordError}</Text>
          ) : null}

          {isRegistering && (
            <>
              <Text style={styles.label}>Confirm Password</Text>
              <View
                style={[
                  styles.passwordContainer,
                  confirmPasswordError ? styles.inputError : null,
                ]}
              >
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Confirm your password"
                  placeholderTextColor={colors.textSecondary}
                  value={confirmPassword}
                  onChangeText={(value) => {
                    setConfirmPassword(value);
                    setConfirmPasswordError('');
                  }}
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() =>
                    setShowConfirmPassword((previous) => !previous)
                  }
                  accessibilityRole="button"
                  accessibilityLabel={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                >
                  <Ionicons
                    name={
                      showConfirmPassword
                        ? 'eye-off-outline'
                        : 'eye-outline'
                    }
                    size={22}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>
              {confirmPasswordError ? (
                <Text style={styles.errorText}>
                  {confirmPasswordError}
                </Text>
              ) : null}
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
              setShowPassword(false);
              setShowConfirmPassword(false);
              clearErrors();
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
    passwordContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: RADIUS.md,
    },
    passwordInput: {
      flex: 1,
      paddingHorizontal: SPACING.md,
      paddingVertical: 14,
      color: colors.text,
      fontSize: 15,
    },
    eyeButton: {
      paddingHorizontal: SPACING.md,
      paddingVertical: 10,
    },
    inputError: {
      borderColor: '#DC2626',
      borderWidth: 1.5,
    },
    errorText: {
      color: '#DC2626',
      fontSize: 12,
      marginTop: 5,
      marginLeft: 2,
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
