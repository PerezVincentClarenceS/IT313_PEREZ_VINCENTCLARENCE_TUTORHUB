
import { fireEvent, render } from '@testing-library/react-native';

import SessionCard from '../components/SessionCard';
import { sessions } from '../data/sessions';
import { ThemeProvider } from '../context/ThemeContext';

describe('SessionCard', () => {
  const session = sessions[0];
  const mockOnPress = jest.fn();

  const renderSessionCard = async () =>
    await render(
      <ThemeProvider>
        <SessionCard session={session} onPress={mockOnPress} />
      </ThemeProvider>,
    );

  beforeEach(() => {
    mockOnPress.mockClear();
  });

  it('renders the session subject and category', async () => {
    const { getByText } = await renderSessionCard();

    expect(getByText(session.subject)).toBeTruthy();
    expect(getByText(session.category)).toBeTruthy();
  });

  it('displays tutor, schedule, room, and available seats', async () => {
    const { getByText } = await renderSessionCard();

    expect(getByText(`Tutor: ${session.tutor}`)).toBeTruthy();
    expect(
      getByText(`${session.day} · ${session.start_time}–${session.end_time}`),
    ).toBeTruthy();
    expect(getByText(`Room: ${session.room}`)).toBeTruthy();
    expect(getByText(`${session.seats} seats`)).toBeTruthy();
  });

  it('calls onPress with the correct session ID', async () => {
    const { getByText } = await renderSessionCard();

    fireEvent.press(getByText('View Session →'));

    expect(mockOnPress).toHaveBeenCalledTimes(1);
    expect(mockOnPress).toHaveBeenCalledWith(session.id);
  });
});
