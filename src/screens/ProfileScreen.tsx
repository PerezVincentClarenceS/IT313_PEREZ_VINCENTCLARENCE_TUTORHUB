
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../config/supabase';
import { SPACING, RADIUS, type ThemeColors, type ThemeName } from '../theme';
import { calculateStudyStreak, getStudyStreakMessage } from '../utils/studyStreak';

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

type BookingRow = {
  id: number;
  status: string;
  student_id: string;
  created_at: string;
};

const AVATAR_EMOJIS = [
  'ðŸ‘¨â€ðŸŽ“', 'ðŸ‘©â€ðŸŽ“', 'ðŸ§‘â€ðŸŽ“', 'ðŸ‘¨â€ðŸ’»', 'ðŸ‘©â€ðŸ’»', 'ðŸ§‘â€ðŸ’»',
  'ðŸ˜€', 'ðŸ˜Ž', 'ðŸ¥°', 'ðŸ¤“', 'ðŸ˜Š', 'ðŸ˜‡',
  'ðŸ±', 'ðŸ¼', 'ðŸ»', 'ðŸ¦Š', 'ðŸ¸', 'ðŸ°',
  'ðŸŒ¸', 'ðŸŒ»', 'ðŸŒˆ', 'â­', 'ðŸ’–', 'ðŸ“š',
  'ðŸŽ¨', 'ðŸš€', 'ðŸ¦‹', 'ðŸ€', 'ðŸŽ§', 'ðŸ†',
];

const themeOptions: {
  key: ThemeName;
  label: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  preview: string;
}[] = [
  {
    key: 'light',
    label: 'Light Mode',
    description: 'Clean and bright appearance',
    icon: 'sunny-outline',
    preview: '#FFFFFF',
  },
  {
    key: 'dark',
    label: 'Dark Mode',
    description: 'Comfortable darker appearance',
    icon: 'moon-outline',
    preview: '#1B2927',
  },
  {
    key: 'pink',
    label: 'Pink Mode',
    description: 'Soft pink appearance',
    icon: 'heart-outline',
    preview: '#F472B6',
  },
  {
    key: 'lime',
    label: 'Light Lime Green Mode',
    description: 'Fresh light green appearance',
    icon: 'leaf-outline',
    preview: '#A3E635',
  },
];

export default function ProfileScreen() {
  const { session, signOut } = useAuth();
  const { theme, colors, setTheme } = useTheme();
  const styles = createStyles(colors);
  const user = session?.user;

  const [fullName, setFullName] = useState(user?.user_metadata?.full_name ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    user?.user_metadata?.avatar_url ?? null,
  );
  const [avatarEmoji, setAvatarEmoji] = useState<string | null>(
    user?.user_metadata?.avatar_emoji ?? null,
  );
  const [studentId, setStudentId] = useState(
    user?.user_metadata?.student_id ?? 'Not available',
  );
  const [totalBookings, setTotalBookings] = useState(0);
  const [completedBookings, setCompletedBookings] = useState(0);
  const [studyStreak, setStudyStreak] = useState({
    currentStreak: 0,
    longestStreak: 0,
    activeDays: new Set<string>(),
  });
  const [memberSince, setMemberSince] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [emojiVisible, setEmojiVisible] = useState(false);
  const [nameInput, setNameInput] = useState(fullName);

  const loadProfile = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const { data, error } = await supabase
      .from('bookings')
      .select('id, status, student_id, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      Alert.alert('Could not load profile', error.message);
    } else {
      const bookings = (data ?? []) as BookingRow[];
      const visibleBookings = bookings.filter(
        (booking) => booking.status !== 'Cancelled',
      );

      setTotalBookings(visibleBookings.length);
      const completed = visibleBookings.filter(
        (booking) => booking.status === 'Completed',
      );

      setCompletedBookings(completed.length);
      setStudyStreak(
        calculateStudyStreak(
          completed.map((booking) =>
            toLocalDateKey(new Date(booking.created_at)),
          ),
        ),
      );

      const registeredStudentId = user.user_metadata?.student_id;

      if (registeredStudentId) {
        setStudentId(registeredStudentId);
      } else if (bookings.length > 0) {
        setStudentId(bookings[0].student_id || 'Not available');
      }
    }

    setFullName(user.user_metadata?.full_name ?? '');
    setAvatarUrl(user.user_metadata?.avatar_url ?? null);
    setAvatarEmoji(user.user_metadata?.avatar_emoji ?? null);
    setMemberSince(
      user.created_at
        ? new Date(user.created_at).toLocaleDateString()
        : 'Not available',
    );

    setLoading(false);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile]),
  );

  const initials =
    fullName
      .trim()
      .split(/\s+/)
      .map((part: string) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'ST';

  const saveName = async () => {
    const trimmedName = nameInput.trim();

    if (trimmedName.length < 2) {
      Alert.alert('Invalid name', 'Please enter your full name.');
      return;
    }

    setSaving(true);

    const { error } = await supabase.auth.updateUser({
      data: { full_name: trimmedName },
    });

    setSaving(false);

    if (error) {
      Alert.alert('Update failed', error.message);
      return;
    }

    setFullName(trimmedName);
    setEditVisible(false);
    Alert.alert('Success', 'Your profile name has been updated.');
  };

  const changePhoto = async () => {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        'Permission required',
        'Please allow photo library access to choose a profile picture.',
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]?.uri) return;

    const selectedUri = result.assets[0].uri;
    setSaving(true);

    const { error } = await supabase.auth.updateUser({
      data: { avatar_url: selectedUri, avatar_emoji: null },
    });

    setSaving(false);

    if (error) {
      Alert.alert('Photo update failed', error.message);
      return;
    }

    setAvatarUrl(selectedUri);
    setAvatarEmoji(null);
    Alert.alert('Success', 'Your profile photo has been updated.');
  };

  const saveAvatarEmoji = async (emoji: string) => {
    setSaving(true);

    const { error } = await supabase.auth.updateUser({
      data: { avatar_url: null, avatar_emoji: emoji },
    });

    setSaving(false);

    if (error) {
      Alert.alert('Avatar update failed', error.message);
      return;
    }

    setAvatarUrl(null);
    setAvatarEmoji(emoji);
    setEmojiVisible(false);
    Alert.alert('Success', 'Your emoji avatar has been updated.');
  };

  const chooseAvatar = () => {
    Alert.alert('Profile Avatar', 'How would you like to set your avatar?', [
      { text: 'Choose Photo', onPress: () => void changePhoto() },
      { text: 'Choose Emoji', onPress: () => setEmojiVisible(true) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const confirmLogout = () => {
    Alert.alert('Log out', 'Are you sure you want to log out of TutorHub?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
          } catch (error) {
            Alert.alert(
              'Logout failed',
              error instanceof Error ? error.message : 'Unable to log out.',
            );
          }
        },
      },
    ]);
  };

  const today = new Date();
  const weekStart = new Date(today);
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));

  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    const dateKey = toLocalDateKey(date);

    return {
      label: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][index],
      active: studyStreak.activeDays.has(dateKey),
      isToday: dateKey === toLocalDateKey(today),
    };
  });

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>My Profile</Text>
            <Text style={styles.headerSubtitle}>
              Manage your student account
            </Text>
          </View>
          <View style={styles.headerIcon}>
            <Ionicons name="person-outline" size={23} color={colors.primary} />
          </View>
        </View>

        <View style={styles.profileCard}>
          <Pressable onPress={chooseAvatar} style={styles.avatarContainer}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatar}>
                <Text style={avatarEmoji ? styles.avatarEmoji : styles.avatarText}>
                  {avatarEmoji || initials}
                </Text>
              </View>
            )}
            <View style={styles.cameraButton}>
              <Ionicons name="camera" size={15} color="#FFFFFF" />
            </View>
          </Pressable>

          <Text style={styles.avatarHint}>Tap avatar to change photo or emoji</Text>
          <Text style={styles.name}>{fullName || 'Student'}</Text>
          <Text style={styles.email}>
            {user?.email ?? 'No email available'}
          </Text>

          <Pressable
            style={styles.editButton}
            onPress={() => {
              setNameInput(fullName);
              setEditVisible(true);
            }}
          >
            <Ionicons name="create-outline" size={17} color="#FFFFFF" />
            <Text style={styles.editButtonText}>Edit Profile</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Booking Overview</Text>
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <Ionicons name="calendar-outline" size={21} color={colors.primary} />
            </View>
            <Text style={styles.statNumber}>
              {loading ? '...' : totalBookings}
            </Text>
            <Text style={styles.statLabel}>Total Bookings</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, styles.completedIcon]}>
              <Ionicons
                name="checkmark-circle-outline"
                size={21}
                color={colors.success}
              />
            </View>
            <Text style={styles.statNumber}>
              {loading ? '...' : completedBookings}
            </Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Study Streak</Text>
        <View style={styles.streakCard}>
          <View style={styles.streakTopRow}>
            <View style={styles.streakMain}>
              <Ionicons name='flame' size={27} color={colors.primary} />
              <Text style={styles.streakNumber}>
                {loading ? '...' : studyStreak.currentStreak}
              </Text>
              <Text style={styles.streakUnit}>day streak</Text>
            </View>

            <View style={styles.streakMiniStat}>
              <Ionicons name='trophy-outline' size={22} color={colors.primary} />
              <Text style={styles.streakMiniNumber}>
                {loading ? '...' : studyStreak.longestStreak}
              </Text>
              <Text style={styles.streakMiniLabel}>Longest</Text>
            </View>
          </View>

          <Text style={styles.streakMessage}>
            {loading
              ? 'Loading your study activity...'
              : getStudyStreakMessage(studyStreak.currentStreak)}
          </Text>

          <Text style={styles.weekTitle}>Weekly Activity</Text>
          <View style={styles.weekRow}>
            {weekDays.map((day) => (
              <View key={day.label} style={styles.weekDay}>
                <View
                  style={[
                    styles.weekDot,
                    day.active && styles.weekDotActive,
                    day.isToday && styles.weekDotToday,
                  ]}
                >
                  {day.active ? (
                    <Ionicons name='checkmark' size={16} color='#FFFFFF' />
                  ) : (
                    <View style={styles.weekDotInner} />
                  )}
                </View>
                <Text style={styles.weekLabel}>{day.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={styles.sectionTitle}>Account Information</Text>
        <View style={styles.infoCard}>
          <InfoRow icon="card-outline" label="Student ID" value={studentId} colors={colors} />
          <View style={styles.separator} />
          <InfoRow icon="mail-outline" label="Email Address" value={user?.email ?? 'Not available'} colors={colors} />
          <View style={styles.separator} />
          <InfoRow icon="time-outline" label="Member Since" value={memberSince || 'Loading...'} colors={colors} />
        </View>

        <Text style={styles.sectionTitle}>Account Settings</Text>
        <View style={styles.infoCard}>
          <SettingRow
            icon="person-outline"
            label="Edit Personal Information"
            onPress={() => {
              setNameInput(fullName);
              setEditVisible(true);
            }}
            colors={colors}
          />
          <View style={styles.separator} />
          <SettingRow
            icon="image-outline"
            label="Change Profile Photo or Emoji"
            onPress={chooseAvatar}
            colors={colors}
          />
          <View style={styles.separator} />
          <SettingRow
            icon="refresh-outline"
            label="Refresh Profile"
            onPress={loadProfile}
            colors={colors}
          />
        </View>

        <Text style={styles.sectionTitle}>Appearance</Text>
        <Text style={styles.themeSubtitle}>
          Choose how TutorHub looks. Your choice is saved automatically.
        </Text>

        <View style={styles.infoCard}>
          {themeOptions.map((option, index) => {
            const selected = theme === option.key;

            return (
              <View key={option.key}>
                <Pressable
                  style={[styles.themeOption, selected && styles.selectedThemeOption]}
                  onPress={() => void setTheme(option.key)}
                >
                  <View style={[styles.themeIcon, { backgroundColor: option.preview }]}>
                    <Ionicons
                      name={option.icon}
                      size={20}
                      color={option.key === 'dark' ? '#FFFFFF' : colors.primaryDark}
                    />
                  </View>
                  <View style={styles.themeTextContainer}>
                    <Text style={styles.themeLabel}>{option.label}</Text>
                    <Text style={styles.themeDescription}>{option.description}</Text>
                  </View>
                  {selected && (
                    <Ionicons name="checkmark-circle" size={23} color={colors.primary} />
                  )}
                </Pressable>
                {index < themeOptions.length - 1 && <View style={styles.separator} />}
              </View>
            );
          })}
        </View>

        <Pressable style={styles.logoutButton} onPress={confirmLogout}>
          <Ionicons name="log-out-outline" size={20} color={colors.danger} />
          <Text style={styles.logoutText}>Log Out</Text>
        </Pressable>

        <Text style={styles.footer}>TutorHub - Student Learning Community</Text>
      </ScrollView>

      {saving && (
        <View style={styles.savingOverlay}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.savingText}>Saving changes...</Text>
        </View>
      )}

      <Modal
        visible={emojiVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEmojiVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Choose Your Avatar</Text>
            <Text style={styles.modalSubtitle}>
              Pick an emoji to represent your profile.
            </Text>

            <View style={styles.emojiGrid}>
              {AVATAR_EMOJIS.map((emoji) => (
                <Pressable
                  key={emoji}
                  style={[
                    styles.emojiOption,
                    avatarEmoji === emoji && styles.selectedEmoji,
                  ]}
                  onPress={() => void saveAvatarEmoji(emoji)}
                  disabled={saving}
                >
                  <Text style={styles.emojiOptionText}>{emoji}</Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              style={styles.cancelButton}
              onPress={() => setEmojiVisible(false)}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={editVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Your Profile</Text>
            <Text style={styles.inputLabel}>Full Name</Text>
            <TextInput
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="Enter your full name"
              placeholderTextColor={colors.textSecondary}
              style={styles.nameInput}
              autoCapitalize="words"
            />
            <View style={styles.modalActions}>
              <Pressable
                style={styles.cancelButton}
                onPress={() => setEditVisible(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.saveButton}
                onPress={saveName}
                disabled={saving}
              >
                <Text style={styles.saveText}>Save Changes</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
  colors,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  colors: ThemeColors;
}) {
  return (
    <View style={rowStyles.infoRow}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <View style={rowStyles.infoText}>
        <Text style={[rowStyles.infoLabel, { color: colors.textSecondary }]}>
          {label}
        </Text>
        <Text style={[rowStyles.infoValue, { color: colors.text }]}>{value}</Text>
      </View>
    </View>
  );
}

function SettingRow({
  icon,
  label,
  onPress,
  colors,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  colors: ThemeColors;
}) {
  return (
    <Pressable style={rowStyles.settingRow} onPress={onPress}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <Text style={[rowStyles.settingLabel, { color: colors.text }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

const rowStyles = StyleSheet.create({
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    gap: 13,
  },
  infoText: { flex: 1 },
  infoLabel: { fontSize: 11 },
  infoValue: { fontSize: 14, fontWeight: '700', marginTop: 3 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 17,
  },
  settingLabel: { flex: 1, fontSize: 14, fontWeight: '600' },
});

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACING.md, paddingBottom: 36 },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: SPACING.lg,
      marginTop: SPACING.sm,
    },
    headerTitle: { fontSize: 27, fontWeight: '800', color: colors.primaryDark },
    headerSubtitle: { color: colors.textSecondary, fontSize: 13, marginTop: 4 },
    headerIcon: {
      width: 43,
      height: 43,
      borderRadius: 14,
      backgroundColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    profileCard: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.xl,
      padding: SPACING.lg,
      alignItems: 'center',
      marginBottom: SPACING.xl,
      borderWidth: 1,
      borderColor: colors.border,
    },
    avatarContainer: {
      marginBottom: 5,
      width: 108,
      height: 108,
      borderRadius: 54,
      borderWidth: 4,
      borderColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 3,
    },
    avatar: {
      width: '100%',
      height: '100%',
      borderRadius: 50,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    avatarText: { color: '#FFFFFF', fontSize: 32, fontWeight: '800' },
    avatarEmoji: { fontSize: 43 },
    avatarHint: {
      color: colors.textSecondary,
      fontSize: 10,
      marginBottom: 9,
    },
    cameraButton: {
      position: 'absolute',
      right: 0,
      bottom: 0,
      backgroundColor: colors.accent,
      width: 31,
      height: 31,
      borderRadius: 16,
      borderWidth: 3,
      borderColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    name: { fontSize: 21, fontWeight: '800', color: colors.text },
    email: { color: colors.textSecondary, fontSize: 13, marginTop: 5 },
    editButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.primary,
      paddingHorizontal: 20,
      paddingVertical: 11,
      borderRadius: RADIUS.full,
      marginTop: 17,
    },
    editButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
    sectionTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: colors.primaryDark,
      marginBottom: 11,
    },
    statsRow: { flexDirection: 'row', gap: 12, marginBottom: SPACING.xl },
    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      padding: 15,
      borderWidth: 1,
      borderColor: colors.border,
    },
    statIcon: {
      width: 39,
      height: 39,
      borderRadius: 12,
      backgroundColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    completedIcon: { backgroundColor: colors.border },
    statNumber: { fontSize: 27, fontWeight: '800', color: colors.primaryDark },
    statLabel: { color: colors.textSecondary, fontSize: 12, marginTop: 3 },
    streakCard: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      padding: 16,
      marginBottom: SPACING.xl,
      borderWidth: 1,
      borderColor: colors.border,
    },
    streakTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    streakMain: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
    },
    streakNumber: {
      fontSize: 30,
      fontWeight: '800',
      color: colors.primaryDark,
    },
    streakUnit: {
      fontSize: 13,
      color: colors.textSecondary,
    },
    streakMiniStat: {
      alignItems: 'center',
      minWidth: 75,
    },
    streakMiniNumber: {
      fontSize: 21,
      fontWeight: '800',
      color: colors.primaryDark,
      marginTop: 3,
    },
    streakMiniLabel: {
      fontSize: 11,
      color: colors.textSecondary,
    },
    streakMessage: {
      color: colors.textSecondary,
      fontSize: 13,
      marginTop: 13,
      marginBottom: 17,
    },
    weekTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
      marginBottom: 13,
    },
    weekRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    weekDay: {
      alignItems: 'center',
      gap: 7,
    },
    weekDot: {
      width: 31,
      height: 31,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    weekDotActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    weekDotToday: {
      borderWidth: 2,
      borderColor: colors.primary,
    },
    weekDotInner: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.textSecondary,
    },
    weekLabel: {
      fontSize: 10,
      color: colors.textSecondary,
    },
    infoCard: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      paddingHorizontal: 15,
      marginBottom: SPACING.xl,
      borderWidth: 1,
      borderColor: colors.border,
    },
    separator: { height: 1, backgroundColor: colors.border },
    themeSubtitle: {
      color: colors.textSecondary,
      fontSize: 13,
      marginTop: -5,
      marginBottom: 12,
    },
    themeOption: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 14,
    },
    selectedThemeOption: { opacity: 1 },
    themeIcon: {
      width: 42,
      height: 42,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    themeTextContainer: { flex: 1 },
    themeLabel: { color: colors.text, fontSize: 14, fontWeight: '700' },
    themeDescription: { color: colors.textSecondary, fontSize: 11, marginTop: 3 },
    logoutButton: {
      height: 53,
      borderRadius: RADIUS.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
      marginTop: 2,
    },
    logoutText: { color: colors.danger, fontSize: 15, fontWeight: '800' },
    footer: {
      color: colors.textSecondary,
      fontSize: 11,
      textAlign: 'center',
      marginTop: 23,
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.45)',
      justifyContent: 'center',
      padding: 22,
    },
    modalCard: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.xl,
      padding: 22,
      maxHeight: '85%',
    },
    modalTitle: {
      color: colors.primaryDark,
      fontSize: 20,
      fontWeight: '800',
      marginBottom: 8,
    },
    modalSubtitle: {
      color: colors.textSecondary,
      fontSize: 13,
      marginBottom: 18,
    },
    emojiGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: 10,
      marginBottom: 20,
    },
    emojiOption: {
      width: 48,
      height: 48,
      borderRadius: 14,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    selectedEmoji: {
      borderColor: colors.primary,
      borderWidth: 2,
      backgroundColor: colors.border,
    },
    emojiOptionText: { fontSize: 27 },
    inputLabel: { color: colors.textSecondary, fontSize: 13, marginBottom: 7 },
    nameInput: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.md,
      paddingHorizontal: 14,
      paddingVertical: 12,
      color: colors.text,
      fontSize: 15,
    },
    modalActions: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 10,
      marginTop: 22,
    },
    cancelButton: {
      paddingHorizontal: 17,
      paddingVertical: 12,
      borderRadius: RADIUS.md,
      backgroundColor: colors.border,
      alignItems: 'center',
    },
    cancelText: { color: colors.text, fontWeight: '700' },
    saveButton: {
      paddingHorizontal: 17,
      paddingVertical: 12,
      borderRadius: RADIUS.md,
      backgroundColor: colors.primary,
    },
    saveText: { color: '#FFFFFF', fontWeight: '700' },
    savingOverlay: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: 'rgba(0,0,0,0.25)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    savingText: { marginTop: 10, color: colors.primary, fontWeight: '700' },
  });
}
