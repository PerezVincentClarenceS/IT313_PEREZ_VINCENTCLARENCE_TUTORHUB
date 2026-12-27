import { filterSessions } from '../utils/filterSessions';
import { sessions } from '../data/sessions';

describe('filterSessions', () => {
  it('finds sessions by subject', () => {
    const result = filterSessions(sessions, 'Web Design', 'All');

    expect(result).toHaveLength(1);
    expect(result[0].subject).toBe('Web Design Fundamentals');
  });

  it('finds sessions by tutor', () => {
    const result = filterSessions(sessions, 'Liam Bennett', 'All');

    expect(result).toHaveLength(1);
    expect(result[0].tutor).toBe('Liam Bennett');
  });

  it('searches without case sensitivity', () => {
    const result = filterSessions(sessions, 'web design', 'All');

    expect(result).toHaveLength(1);
  });

  it('filters sessions by category', () => {
    const result = filterSessions(sessions, '', 'Business');

    expect(result).toHaveLength(2);
    expect(result.every((session) => session.category === 'Business')).toBe(true);
  });

  it('combines search and category filters', () => {
    const result = filterSessions(sessions, 'Financial', 'Business');

    expect(result).toHaveLength(1);
    expect(result[0].subject).toBe('Financial Literacy');
  });

  it('returns all sessions when search is empty and category is All', () => {
    const result = filterSessions(sessions, '', 'All');

    expect(result).toHaveLength(8);
  });
});
