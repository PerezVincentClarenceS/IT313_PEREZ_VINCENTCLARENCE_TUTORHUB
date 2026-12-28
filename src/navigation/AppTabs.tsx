
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import SessionsScreen from '../screens/SessionsScreen';
import MyBookingsScreen from '../screens/MyBookingsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../config/supabase';

export type AppTabParamList = {
  Sessions: undefined;
  'My Bookings': undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<AppTabParamList>();

export default function AppTabs() {
  const { colors } = useTheme();
  const { session } = useAuth();
  const userId = session?.user.id;

  const [pendingCount, setPendingCount] = useState(0);

  const loadPendingCount = useCallback(async () => {
    if (!userId) {
      setPendingCount(0);
      return;
    }

    const { count, error } = await supabase
      .from('bookings')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'Pending')
      .is('hidden_at', null);

    if (error) {
      console.warn('Unable to load pending booking count:', error.message);
      return;
    }

    setPendingCount(count ?? 0);
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setPendingCount(0);
      return;
    }

    void loadPendingCount();

    // Listen for booking changes in real time.
    const channel = supabase
      .channel(`pending-bookings-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void loadPendingCount();
        },
      )
      .subscribe();

    // Backup refresh in case Realtime is unavailable.
    const interval = setInterval(() => {
      void loadPendingCount();
    }, 5000);

    // Refresh when the app returns to the foreground.
    const appStateSubscription = AppState.addEventListener(
      'change',
      (state) => {
        if (state === 'active') {
          void loadPendingCount();
        }
      },
    );

    return () => {
      clearInterval(interval);
      appStateSubscription.remove();
      void supabase.removeChannel(channel);
    };
  }, [userId, loadPendingCount]);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 64,
          paddingTop: 7,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        tabBarBadgeStyle: {
          backgroundColor: colors.danger,
          color: '#FFFFFF',
          fontSize: 10,
          fontWeight: '800',
        },
        tabBarIcon: ({ color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          if (route.name === 'Sessions') {
            iconName = 'book-outline';
          } else if (route.name === 'My Bookings') {
            iconName = 'calendar-outline';
          } else {
            iconName = 'person-circle-outline';
          }

          return (
            <Ionicons name={iconName} size={size} color={color} />
          );
        },
      })}
    >
      <Tab.Screen
        name="Sessions"
        component={SessionsScreen}
      />

      <Tab.Screen
        name="My Bookings"
        component={MyBookingsScreen}
        options={{
          tabBarBadge: pendingCount > 0 ? pendingCount : undefined,
        }}
      />

      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
      />
    </Tab.Navigator>
  );
}
