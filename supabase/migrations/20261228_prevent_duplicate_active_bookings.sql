-- Prevent users from having multiple active bookings
-- for the same tutoring session.
-- Completed and Cancelled bookings are excluded.

CREATE UNIQUE INDEX IF NOT EXISTS
  bookings_unique_active_user_session
ON public.bookings (user_id, session_id)
WHERE status IN ('Pending', 'Confirmed');
