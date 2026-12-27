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
import { supabase } from '../config/supabase';
import { COLORS, SPACING, RADIUS } from '../theme';

type BookingRow = {
  id: number;
  status: string;
  student_id: string;
  created_at: string;
};

export default function ProfileScreen() {
  const { session, signOut } = useAuth();
  const user = session?.user;

  const [fullName, setFullName] = useState(
    user?.user_metadata?.full_name ?? '',
  );
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    user?.user_metadata?.avatar_url ?? null,
  );
  const [studentId, setStudentId] = useState('Not available');
  const [totalBookings, setTotalBookings] = useState(0);
  const [completedBookings, setCompletedBookings] = useState(0);
  const [memberSince, setMemberSince] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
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
      setCompletedBookings(
        visibleBookings.filter(
          (booking) => booking.status === 'Completed',
        ).length,
      );

      if (bookings.length > 0) {
        setStudentId(bookings[0].student_id || 'Not available');
      }
    }

    setFullName(user.user_metadata?.full_name ?? '');
    setAvatarUrl(user.user_metadata?.avatar_url ?? null);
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

  const initials = fullName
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
      data: { avatar_url: selectedUri },
    });

    setSaving(false);

    if (error) {
      Alert.alert('Photo update failed', error.message);
      return;
    }

    setAvatarUrl(selectedUri);
    Alert.alert('Success', 'Your profile photo has been updated.');
  };

  const confirmLogout = () => {
    Alert.alert(
      'Log out',
      'Are you sure you want to log out of TutorHub?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            const result = await signOut();

            if (result.error) {
              Alert.alert('Logout failed', result.error);
            }
          },
        },
      ],
    );
  };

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
            <Ionicons name="person-outline" size={23} color={COLORS.primary} />
          </View>
        </View>

        <View style={styles.profileCard}>
          <Pressable onPress={changePhoto} style={styles.avatarContainer}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
            )}
            <View style={styles.cameraButton}>
              <Ionicons name="camera" size={15} color="#FFFFFF" />
            </View>
          </Pressable>

          <Text style={styles.name}>
            {fullName || 'Student'}
          </Text>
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
              <Ionicons
                name="calendar-outline"
                size={21}
                color={COLORS.primary}
              />
            </View>
            <Text style={styles.statNumber}>
              {loading ? '�' : totalBookings}
            </Text>
            <Text style={styles.statLabel}>Total Bookings</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, styles.completedIcon]}>
              <Ionicons
                name="checkmark-circle-outline"
                size={21}
                color="#15803D"
              />
            </View>
            <Text style={styles.statNumber}>
              {loading ? '�' : completedBookings}
            </Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Account Information</Text>

        <View style={styles.infoCard}>
          <InfoRow
            icon="card-outline"
            label="Student ID"
            value={studentId}
          />
          <View style={styles.separator} />
          <InfoRow
            icon="mail-outline"
            label="Email Address"
            value={user?.email ?? 'Not available'}
          />
          <View style={styles.separator} />
          <InfoRow
            icon="time-outline"
            label="Member Since"
            value={memberSince || 'Loading...'}
          />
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
          />
          <View style={styles.separator} />
          <SettingRow
            icon="image-outline"
            label="Change Profile Photo"
            onPress={changePhoto}
          />
          <View style={styles.separator} />
          <SettingRow
            icon="refresh-outline"
            label="Refresh Profile"
            onPress={loadProfile}
          />
        </View>

        <Pressable style={styles.logoutButton} onPress={confirmLogout}>
          <Ionicons name="log-out-outline" size={20} color="#DC2626" />
          <Text style={styles.logoutText}>Log Out</Text>
        </Pressable>

        <Text style={styles.footer}>TutorHub � Student Learning Community</Text>
      </ScrollView>

      {saving && (
        <View style={styles.savingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.savingText}>Saving changes...</Text>
        </View>
      )}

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
              placeholderTextColor={COLORS.textSecondary}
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
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={20} color={COLORS.primary} />
      <View style={styles.infoText}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

function SettingRow({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.settingRow} onPress={onPress}>
      <Ionicons name={icon} size={20} color={COLORS.primary} />
      <Text style={styles.settingLabel}>{label}</Text>
      <Ionicons
        name="chevron-forward"
        size={18}
        color={COLORS.textSecondary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.md,
    paddingBottom: 36,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    marginTop: SPACING.sm,
  },
  headerTitle: {
    fontSize: 27,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  headerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  headerIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#DCEFEA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatarContainer: {
    marginBottom: 12,
  },
  avatar: {
    width: 94,
    height: 94,
    borderRadius: 47,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
  },
  cameraButton: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.accent,
    width: 31,
    height: 31,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.text,
  },
  email: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 5,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: RADIUS.full,
    marginTop: 17,
  },
  editButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.primaryDark,
    marginBottom: 11,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: SPACING.xl,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: '#DCEFEA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  completedIcon: {
    backgroundColor: '#DCFCE7',
  },
  statNumber: {
    fontSize: 27,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  statLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 3,
  },
  infoCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 15,
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    gap: 13,
  },
  infoText: {
    flex: 1,
  },
  infoLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  infoValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 3,
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 17,
  },
  settingLabel: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  logoutButton: {
    height: 53,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 2,
  },
  logoutText: {
    color: '#DC2626',
    fontSize: 15,
    fontWeight: '800',
  },
  footer: {
    color: COLORS.textSecondary,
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
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: 22,
  },
  modalTitle: {
    color: COLORS.primaryDark,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 20,
  },
  inputLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginBottom: 7,
  },
  nameInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.text,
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
    backgroundColor: '#F1F5F9',
  },
  cancelText: {
    color: COLORS.text,
    fontWeight: '700',
  },
  saveButton: {
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  saveText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  savingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  savingText: {
    marginTop: 10,
    color: COLORS.primary,
    fontWeight: '700',
  },
});
