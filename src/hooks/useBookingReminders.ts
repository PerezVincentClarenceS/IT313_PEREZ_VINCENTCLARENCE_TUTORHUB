import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const STORAGE_KEY = 'tutorhub-booking-reminders';

type ReminderMap = Record<number, string>;

export default function useBookingReminders() {
  const [reminders, setReminders] = useState<ReminderMap>({});
  const [isLoaded, setIsLoaded] = useState(false);
  const remindersRef = useRef<ReminderMap>({});

  useEffect(() => {
    let mounted = true;

    const restoreReminders = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        const parsed: ReminderMap = saved ? JSON.parse(saved) : {};
        const scheduled =
          await Notifications.getAllScheduledNotificationsAsync();

        const activeIds = new Set(
          scheduled.map((notification) => notification.identifier),
        );

        const restored = Object.fromEntries(
          Object.entries(parsed).filter(([, id]) => activeIds.has(id)),
        ) as ReminderMap;

        if (mounted) {
          remindersRef.current = restored;
          setReminders(restored);
        }

        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(restored));
      } catch (error) {
        console.warn('Could not restore booking reminders:', error);
      } finally {
        if (mounted) setIsLoaded(true);
      }
    };

    void restoreReminders();

    return () => {
      mounted = false;
    };
  }, []);

  const saveReminder = useCallback(
    async (bookingId: number, notificationId: string) => {
      const updated = {
        ...remindersRef.current,
        [bookingId]: notificationId,
      };

      remindersRef.current = updated;
      setReminders(updated);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    },
    [],
  );

  const cancelReminder = useCallback(async (bookingId: number) => {
    const notificationId = remindersRef.current[bookingId];
    if (!notificationId) return;

    await Notifications.cancelScheduledNotificationAsync(notificationId);

    const updated = { ...remindersRef.current };
    delete updated[bookingId];

    remindersRef.current = updated;
    setReminders(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, []);

  return { reminders, isLoaded, saveReminder, cancelReminder };
}
