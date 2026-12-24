// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import SignIn from '../src/app/sign-in/page';
import SignUp from '../src/app/sign-up/page';

vi.mock('../src/lib/session', () => ({ readSession: async () => ({}) }));

afterEach(cleanup);

test('sign-in points to registration and preserves both recovery paths', async () => {
  render(await SignIn({ searchParams: Promise.resolve({ expired: '1' }) }));
  const access = screen.getByRole('navigation', { name: 'Account access' });
  expect(within(access).getByRole('link', { name: 'Sign in' }).getAttribute('aria-current')).toBe(
    'page',
  );
  expect(within(access).getByRole('link', { name: 'Create account' }).getAttribute('href')).toBe(
    '/sign-up',
  );
  expect(screen.getByRole('status').textContent).toMatch(/session has ended/i);
  expect(screen.getByRole('link', { name: 'Forgot password?' }).getAttribute('href')).toBe(
    '/forgot-password',
  );
  expect(screen.getByRole('link', { name: 'Set a new password' }).getAttribute('href')).toBe(
    '/reset-password',
  );
});

test('sign-up identifies the active route and exposes the existing registration fields', async () => {
  render(await SignUp());
  const access = screen.getByRole('navigation', { name: 'Account access' });
  expect(
    within(access).getByRole('link', { name: 'Create account' }).getAttribute('aria-current'),
  ).toBe('page');
  expect(within(access).getByRole('link', { name: 'Sign in' }).getAttribute('href')).toBe(
    '/sign-in',
  );
  expect(screen.getByLabelText('Phone number (optional)').hasAttribute('required')).toBe(false);
  expect(screen.getByLabelText('Password', { exact: true }).getAttribute('minlength')).toBe('12');
  expect(screen.getByLabelText('Confirm password').hasAttribute('required')).toBe(true);
});
