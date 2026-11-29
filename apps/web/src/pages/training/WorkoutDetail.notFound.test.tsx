// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/ui/Toast';
import { queryKeys } from '@/lib/queries';
import WorkoutDetail from './WorkoutDetail';

vi.mock('@/lib/api', () => ({
  api: vi.fn(async () => {
    throw new Error('network should not run in this test');
  }),
  ApiError: class ApiError extends Error {
    status = 500;
  },
}));

vi.mock('@/lib/queries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/queries')>();
  return {
    ...actual,
    useMe: () => ({ data: { id: 'usr_1', displayName: 'Sam' } }),
  };
});

function renderDetail(path: string, todayData: unknown) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  client.setQueryData(queryKeys.workoutToday, todayData);
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/workouts/:id" element={<WorkoutDetail />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
});

describe('WorkoutDetail deep links', () => {
  it('shows a not-found state for an unknown workout id, not a rest day', async () => {
    renderDetail('/workouts/bad-id', { session: null, resolved: null });
    expect(await screen.findByRole('heading', { name: /workout not found/i })).toBeDefined();
    expect(screen.queryByText(/no session today/i)).toBeNull();
    expect(screen.queryByText(/rest day/i)).toBeNull();
  });

  it('shows a not-found state when the id is not today\'s session', async () => {
    renderDetail('/workouts/ws-other', {
      session: {
        id: 'ws-today',
        planId: 'plan-1',
        focus: 'full_body',
        status: 'pending',
        localDate: '2026-11-29',
        exercises: [],
      },
      resolved: null,
    });
    expect(await screen.findByRole('heading', { name: /workout not found/i })).toBeDefined();
    expect(screen.queryByText(/no session today/i)).toBeNull();
  });
});
