import { fireEvent, render } from '@testing-library/react-native';

import SessionCard from '../components/SessionCard';
import { sessions } from '../data/sessions';
import { ThemeProvider } from '../context/ThemeContext';

describe('SessionCard', () => {
  const session = sessions[0];
  const mockOnPress = jest.fn();

  const renderSessionCard = async (
    remainingSeats = session.seats,
    isFull = false,
  ) =>
    await render(
      <ThemeProvider>
        <SessionCard
          session={session}
          remainingSeats={remainingSeats}
          isFull={isFull}
          onPress={mockOnPress}
        />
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

  it('displays tutor, schedule, room, and remaining seats', async () => {
    const { getByText } = await renderSessionCard();

    expect(getByText(`Tutor: ${session.tutor}`)).toBeTruthy();
    expect(
      getByText(`${session.day} · ${session.start_time}–${session.end_time}`),
    ).toBeTruthy();
    expect(getByText(`Room: ${session.room}`)).toBeTruthy();
    expect(getByText(`${session.seats} seats left`)).toBeTruthy();
  });

  it('displays the updated remaining seat count', async () => {
    const { getByText } = await renderSessionCard(2, false);

    expect(getByText('2 seats left')).toBeTruthy();
  });

  it('displays FULL when no seats remain', async () => {
    const { getByText } = await renderSessionCard(0, true);

    expect(getByText('FULL')).toBeTruthy();
  });

  it('calls onPress with the correct session ID', async () => {
    const { getByText } = await renderSessionCard();

    fireEvent.press(getByText('View Session →'));

    expect(mockOnPress).toHaveBeenCalledTimes(1);
    expect(mockOnPress).toHaveBeenCalledWith(session.id);
  });
});
