
import { sortSessions } from '../utils/sortSessions';
import { sessions } from '../data/sessions';

describe('sortSessions', () => {
  it('sorts sessions by day and time', () => {
    const result = sortSessions(sessions, 'schedule');

    expect(result[0].subject).toBe('Web Design Fundamentals');
    expect(result[result.length - 1].subject).toBe('Computer Networking');
  });

  it('sorts sessions by most available seats', () => {
    const result = sortSessions(sessions, 'seats');

    expect(result[0].seats).toBe(6);
    expect(result[1].seats).toBe(6);
  });

  it('sorts sessions alphabetically by subject', () => {
    const result = sortSessions(sessions, 'subject');

    expect(result[0].subject).toBe('Computer Networking');
    expect(result[1].subject).toBe('Creative Writing');
  });

  it('does not modify the original sessions array', () => {
    const original = [...sessions];

    sortSessions(sessions, 'subject');

    expect(sessions).toEqual(original);
  });
});
