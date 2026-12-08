// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import Home from '../src/app/page';
import ErrorBoundary from '../src/app/error';
import Loading from '../src/app/loading';
import { ApplicationShell } from '../src/components/application-shell';

vi.mock('next/server', () => ({ connection: async () => undefined }));
vi.mock('../src/features/platform/platform-status', () => ({
  ApiStatus: () => <p role="status">API connected</p>,
}));

afterEach(cleanup);

test('renders the home page within the accessible application shell', async () => {
  render(<ApplicationShell>{await Home()}</ApplicationShell>);
  const main = screen.getByRole('main');
  expect(within(main).getByRole('heading', { name: 'V-Inveztor' })).toBeDefined();
  expect(within(main).getByRole('status').textContent).toBe('API connected');
  expect(screen.getByRole('link', { name: 'Skip to content' }).getAttribute('href')).toBe(
    `#${main.id}`,
  );
});

test('provides loading feedback and lets a user retry after an error', () => {
  render(<Loading />);
  expect(screen.getByRole('status').textContent).toMatch(/loading/i);
  const reset = vi.fn();
  render(<ErrorBoundary reset={reset} />);
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(reset).toHaveBeenCalledOnce();
});
