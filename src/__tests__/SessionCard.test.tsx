import { fireEvent, render } from '@testing-library/react-native';

import SessionCard from '../components/SessionCard';
import { sessions } from '../data/sessions';

describe('SessionCard', () => {
  const session = sessions[0];
  const mockOnPress = jest.fn();

  beforeEach(() => {
    mockOnPress.mockClear();
  });

  it('renders the session subject and category', async () => {
    const { getByText } = await render(
      <SessionCard session={session} onPress={mockOnPress} />,
    );

    expect(getByText(session.subject)).toBeTruthy();
    expect(getByText(session.category)).toBeTruthy();
  });

  it('displays tutor, schedule, room, and available seats', async () => {
    const { getByText } = await render(
      <SessionCard session={session} onPress={mockOnPress} />,
    );

    expect(getByText(`Tutor: ${session.tutor}`)).toBeTruthy();
    expect(
      getByText(`${session.day} · ${session.start_time}–${session.end_time}`),
    ).toBeTruthy();
    expect(getByText(`Room: ${session.room}`)).toBeTruthy();
    expect(getByText(`${session.seats} seats`)).toBeTruthy();
  });

  it('calls onPress with the correct session ID', async () => {
    const { getByText } = await render(
      <SessionCard session={session} onPress={mockOnPress} />,
    );

    await fireEvent.press(getByText('View Session →'));

    expect(mockOnPress).toHaveBeenCalledTimes(1);
    expect(mockOnPress).toHaveBeenCalledWith(session.id);
  });
});
