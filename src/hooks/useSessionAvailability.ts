import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../config/supabase';
import { useAuth } from '../context/AuthContext';
import { getSessionBookingCounts } from '../services/bookingsApi';

const AVAILABILITY_QUERY_KEY = ['session-availability'];

export default function useSessionAvailability() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const userId = session?.user.id;

  const query = useQuery({
    queryKey: AVAILABILITY_QUERY_KEY,
    queryFn: getSessionBookingCounts,
    refetchInterval: 5_000,
    refetchIntervalInBackground: true,
  });

  const myBookingsQuery = useQuery({
    queryKey: ['my-active-session-bookings', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bookings')
        .select('session_id')
        .eq('user_id', userId!)
        .in('status', ['Pending', 'Confirmed']);

      if (error) throw new Error(error.message);

      return (data ?? []).map((booking) => Number(booking.session_id));
    },
    refetchInterval: 5_000,
    refetchIntervalInBackground: true,
  });

  useEffect(() => {
    const channel = supabase
      .channel('session-booking-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings',
        },
        () => {
          void queryClient.invalidateQueries({
            queryKey: AVAILABILITY_QUERY_KEY,
          });

          void queryClient.invalidateQueries({
            queryKey: ['my-active-session-bookings'],
          });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const bookingCounts = new Map(
    (query.data ?? []).map((item) => [
      item.session_id,
      item.active_bookings,
    ]),
  );

  const myBookedSessionIds = new Set(myBookingsQuery.data ?? []);

  const getAvailability = (sessionId: number, capacity: number) => {
    const activeBookings = bookingCounts.get(sessionId) ?? 0;
    const remainingSeats = Math.max(0, capacity - activeBookings);

    return {
      activeBookings,
      remainingSeats,
      isFull: remainingSeats === 0,
    };
  };

  const isBooked = (sessionId: number) =>
    myBookedSessionIds.has(sessionId);

  return {
    ...query,
    getAvailability,
    isBooked,
    isMyBookingsLoading: myBookingsQuery.isLoading,
    refetchMyBookings: myBookingsQuery.refetch,
  };
}
