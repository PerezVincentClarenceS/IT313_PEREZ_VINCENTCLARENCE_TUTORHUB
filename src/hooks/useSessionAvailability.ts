import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../config/supabase';
import { getSessionBookingCounts } from '../services/bookingsApi';

const AVAILABILITY_QUERY_KEY = ['session-availability'];

export default function useSessionAvailability() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: AVAILABILITY_QUERY_KEY,
    queryFn: getSessionBookingCounts,
    refetchInterval: 5_000,
    refetchIntervalInBackground: true,
  });

  useEffect(() => {
    const channel = supabase
      .channel('session-availability-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings',
        },
        () => {
          queryClient.invalidateQueries({
            queryKey: AVAILABILITY_QUERY_KEY,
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

  const getAvailability = (sessionId: number, capacity: number) => {
    const activeBookings = bookingCounts.get(sessionId) ?? 0;
    const remainingSeats = Math.max(0, capacity - activeBookings);

    return {
      activeBookings,
      remainingSeats,
      isFull: remainingSeats === 0,
    };
  };

  return {
    ...query,
    getAvailability,
  };
}
