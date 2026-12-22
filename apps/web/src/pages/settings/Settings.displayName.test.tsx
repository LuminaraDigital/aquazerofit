// @vitest-environment jsdom
/**
 * Settings used to fall back to the email local-part when displayName was
 * empty, so a generated address such as tundji+qa1129@ showed that prefix
 * in the Profile & Settings header even though the Home greeting said
 * "Hey there". The visible name must use the same generated-name check.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const mocks = vi.hoisted(() => ({
  me: {
    displayName: '' as string | null,
    email: 'tundji+qa1129@mail.grokbot.com' as string | null,
  },
  profile: {
    userId: 'u1',
    weightKg: 70,
    heightCm: 175,
    age: 30,
    sex: 'unspecified' as const,
    goal: 'maintain' as const,
    activityLevel: 'moderate' as const,
    exerciseExperience: 'beginner' as const,
    dietaryPreferences: [] as string[],
    allergies: [] as string[],
    equipment: ['none'],
    unitPreference: 'metric' as const,
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
}));

vi.mock('../../lib/api', () => ({
  api: vi.fn(),
  tokenStore: { isAuthenticated: true },
  ApiError: class ApiError extends Error {},
}));
vi.mock('../../lib/telegram', () => ({
  haptic: vi.fn(),
  isTMA: () => false,
  getTelegramInitData: () => null,
  openExternalLink: vi.fn(),
}));
vi.mock('../../lib/queries', () => ({
  useSetCredentials: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useLinkTelegram: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useProfile: () => ({
    data: mocks.profile,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useEntitlements: () => ({
    data: { tier: 'free', activeBillingSources: undefined },
  }),
  useConsents: () => ({
    data: {
      wellnessDataProcessing: true,
      aiPersonalisation: false,
      anonymisedAnalytics: false,
      reminders: true,
    },
  }),
  useMe: () => ({
    data: { displayName: mocks.me.displayName, email: mocks.me.email },
  }),
  useAuthActions: () => ({ logout: vi.fn() }),
  useUpdateProfile: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateConsents: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateMe: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

import Settings from './Settings';

function renderSettings() {
  return render(
    <MemoryRouter initialEntries={['/settings']}>
      <Routes>
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  mocks.me.displayName = '';
  mocks.me.email = 'tundji+qa1129@mail.grokbot.com';
  Element.prototype.scrollIntoView = vi.fn() as unknown as Element['scrollIntoView'];
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Settings profile name', () => {
  it('shows the generic label when displayName is empty, not the email prefix', () => {
    renderSettings();
    expect(screen.getByRole('heading', { level: 2, name: 'AquaZeroFit member' })).toBeDefined();
    expect(screen.queryByText('tundji+qa1129')).toBeNull();
  });

  it('does not put the email prefix into the name editor', () => {
    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: 'Edit name' }));
    const input = screen.getByLabelText('Display name') as HTMLInputElement;
    expect(input.value).toBe('');
  });

  it('hides a generated prefix that was stored as the display name', () => {
    mocks.me.displayName = 'tundji+qa1129';
    renderSettings();
    expect(screen.getByRole('heading', { level: 2, name: 'AquaZeroFit member' })).toBeDefined();
    expect(screen.queryByRole('heading', { level: 2, name: 'tundji+qa1129' })).toBeNull();
  });

  it('keeps a short alphabetic name that matches the email prefix', () => {
    mocks.me.displayName = 'Ada';
    mocks.me.email = 'ada@example.com';
    renderSettings();
    expect(screen.getByRole('heading', { level: 2, name: 'Ada' })).toBeDefined();
  });

  it('keeps a full real name', () => {
    mocks.me.displayName = 'Sam Rivers';
    mocks.me.email = 'sam@example.com';
    renderSettings();
    expect(screen.getByRole('heading', { level: 2, name: 'Sam Rivers' })).toBeDefined();
  });
});
