
import { supabase } from '../config/supabase';

export type CreateBookingInput = {
  userId: string;
  sessionId: number;
  studentId: string;
  topic: string;
};

export type SessionBookingCount = {
  session_id: number;
  active_bookings: number;
};

export async function getSessionBookingCounts(): Promise<
  SessionBookingCount[]
> {
  const { data, error } = await supabase.rpc(
    'get_session_booking_counts',
  );

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []) as Array<{
    session_id: number | string;
    active_bookings: number | string;
  }>;

  return rows.map(
    (item): SessionBookingCount => ({
      session_id: Number(item.session_id),
      active_bookings: Number(item.active_bookings),
    }),
  );
}

export async function createBooking(input: CreateBookingInput) {
  const { data, error } = await supabase
    .from('bookings')
    .insert({
      user_id: input.userId,
      session_id: input.sessionId,
      student_id: input.studentId,
      topic: input.topic.trim(),
      status: 'Pending',
      checked_in: false,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(
        'You already have an active booking for this session.',
      );
    }

    throw new Error(error.message);
  }

  return data;
}

export async function getMyBookings(userId: string) {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('user_id', userId)
    .is('hidden_at', null)
    .neq('status', 'Cancelled')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  return data ?? [];
}

export async function cancelBooking(
  bookingId: number,
  userId: string,
) {
  const { data, error } = await supabase
    .from('bookings')
    .update({ status: 'Cancelled' })
    .eq('id', bookingId)
    .eq('user_id', userId)
    .in('status', ['Pending', 'Confirmed'])
    .select()
    .maybeSingle();

  if (error) throw new Error(error.message);

  if (!data) {
    throw new Error('This booking can no longer be cancelled.');
  }

  return data;
}

export async function checkInBooking(
  bookingId: number,
  userId: string,
) {
  const { data, error } = await supabase
    .from('bookings')
    .update({ checked_in: true })
    .eq('id', bookingId)
    .eq('user_id', userId)
    .in('status', ['Pending', 'Confirmed'])
    .eq('checked_in', false)
    .select()
    .maybeSingle();

  if (error) throw new Error(error.message);

  if (!data) {
    throw new Error('This booking cannot be checked in.');
  }

  return data;
}

export async function hideBookings(
  bookingIds: number[],
  userId: string,
) {
  if (bookingIds.length === 0) {
    throw new Error('Please select at least one booking.');
  }

  const { data, error } = await supabase
    .from('bookings')
    .update({ hidden_at: new Date().toISOString() })
    .eq('user_id', userId)
    .in('id', bookingIds)
    .is('hidden_at', null)
    .select('id');

  if (error) throw new Error(error.message);

  if (!data || data.length !== bookingIds.length) {
    throw new Error(
      'Some bookings could not be hidden. Please refresh and try again.',
    );
  }

  return data;
}
