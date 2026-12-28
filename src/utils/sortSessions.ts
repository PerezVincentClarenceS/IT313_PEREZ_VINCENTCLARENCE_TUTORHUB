
import type { TutorSession } from '../types/tutoring';

export type SessionSortOption = 'schedule' | 'seats' | 'subject';

const dayOrder: Record<TutorSession['day'], number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function sortSessions(
  sessions: TutorSession[],
  sortBy: SessionSortOption,
): TutorSession[] {
  return [...sessions].sort((a, b) => {
    switch (sortBy) {
      case 'seats':
        return b.seats - a.seats ||
          dayOrder[a.day] - dayOrder[b.day] ||
          a.start_time.localeCompare(b.start_time);

      case 'subject':
        return a.subject.localeCompare(b.subject);

      case 'schedule':
      default:
        return dayOrder[a.day] - dayOrder[b.day] ||
          a.start_time.localeCompare(b.start_time);
    }
  });
}
