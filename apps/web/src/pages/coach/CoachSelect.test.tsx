// @vitest-environment jsdom
import { COACHES } from '@aquazerofit/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import CoachSelect from './CoachSelect';

vi.mock('@/components/ui/Toast', () => ({ useToast: () => ({}) }));
vi.mock('@/components/ui/BottomNav', () => ({ BottomNav: () => null }));
vi.mock('@/components/progress/LevelBar', () => ({ LevelBar: () => null }));
vi.mock('@/lib/queries', () => ({
  useSelectCoach: () => ({}),
  usePurchaseCoach: () => ({}),
  useCoachRoster: () => ({
    data: {
      activeCoachId: 'akin',
      roster: COACHES.map((coach) => ({ ...coach, voiceWord: coach.voice.word })),
      entitlements: COACHES.map((coach) => ({
        coachId: coach.id, unlocked: coach.unlock.kind === 'free', bondXp: 0,
      })),
    },
  }),
}));

afterEach(cleanup);

it('shows the active coach, disciplines and a sample of each voice', () => {
  render(<MemoryRouter><CoachSelect /></MemoryRouter>);
  expect(screen.getByText('In your corner')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Open chat with Akin Celsus' })).toBeTruthy();
  expect(screen.getByText('Muay Thai · Lethwei · Taekwondo')).toBeTruthy();
  expect(screen.getByText(/Show up. Stay kind. Go again./)).toBeTruthy();
});

it('combines discipline and personality searches with availability and can reset both', () => {
  render(<MemoryRouter><CoachSelect /></MemoryRouter>);
  const search = screen.getByRole('searchbox');
  fireEvent.change(search, { target: { value: '  sanda ' } });
  expect(screen.getByText('Leon Tan')).toBeTruthy();
  expect(screen.queryByText('Akin Celsus')).toBeNull();
  fireEvent.change(search, { target: { value: 'wry' } });
  expect(screen.getByText('Rhys Mercer')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Locked' }));
  expect(screen.queryByText('Rhys Mercer')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Show all coaches' }));
  expect(screen.getAllByRole('article')).toHaveLength(COACHES.length);
});
