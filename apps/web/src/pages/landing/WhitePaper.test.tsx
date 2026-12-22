// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WhitePaper from './WhitePaper';

vi.mock('../../lib/telegram', () => ({ isTMA: () => false }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('turns pages, follows the contents and keeps the PDF optional', () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  render(<MemoryRouter initialEntries={['/white-paper']}><WhitePaper /></MemoryRouter>);
  const button = (name: string) => screen.getByRole('button', { name });
  expect(button('Previous page').hasAttribute('disabled')).toBe(true);
  fireEvent.click(button('Turn forward'));
  fireEvent.click(button('07 The scoring rules'));
  expect(screen.getByText('Page 7 of 12')).toBeTruthy();
  fireEvent.keyDown(window, { key: 'ArrowLeft' });
  expect(screen.getByText('Page 6 of 12')).toBeTruthy();
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '12' } });
  expect(button('Next page').hasAttribute('disabled')).toBe(true);
  expect(screen.getByRole('link', { name: /Download PDF/ }).hasAttribute('download')).toBe(true);
});
