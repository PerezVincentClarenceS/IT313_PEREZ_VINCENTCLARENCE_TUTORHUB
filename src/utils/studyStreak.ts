export type StudyStreakResult = {
  currentStreak: number;
  longestStreak: number;
  activeDays: Set<string>;
};

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function addDays(date: Date, amount: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

export function calculateStudyStreak(
  completedDates: string[],
  today = new Date(),
): StudyStreakResult {
  const activeDays = new Set(completedDates);
  const todayKey = toLocalDateKey(today);
  const yesterdayKey = toLocalDateKey(addDays(today, -1));

  let currentStreak = 0;
  let longestStreak = 0;

  const sortedDates = Array.from(activeDays).sort();

  let previousDate: Date | null = null;
  let runningStreak = 0;

  for (const dateKey of sortedDates) {
    const currentDate = new Date(`${dateKey}T00:00:00`);

    if (Number.isNaN(currentDate.getTime())) {
      continue;
    }

    if (
      previousDate &&
      toLocalDateKey(addDays(previousDate, 1)) === dateKey
    ) {
      runningStreak += 1;
    } else {
      runningStreak = 1;
    }

    longestStreak = Math.max(longestStreak, runningStreak);
    previousDate = currentDate;
  }

  const streakEndDate = activeDays.has(todayKey)
    ? todayKey
    : yesterdayKey;

  if (activeDays.has(streakEndDate)) {
    let cursor = new Date(`${streakEndDate}T00:00:00`);

    while (activeDays.has(toLocalDateKey(cursor))) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    }
  }

  return {
    currentStreak,
    longestStreak,
    activeDays,
  };
}

export function getStudyStreakMessage(streak: number): string {
  if (streak === 0) {
    return 'Complete a tutoring session to start your study streak!';
  }

  if (streak === 1) {
    return 'Great start! Keep learning tomorrow!';
  }

  if (streak < 7) {
    return 'Amazing progress! Keep your learning streak alive!';
  }

  if (streak < 30) {
    return 'One week of dedication! You are doing great!';
  }

  return 'Outstanding dedication! You are a learning champion!';
}
