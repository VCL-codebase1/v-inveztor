import { expect, it } from 'vitest';
import { earnings, numeric, ngn } from './model';
it('preserves debit signs and naira fractions for exports', () => {
  expect(numeric('-₦784,000')).toBe(-784000);
  expect(numeric('+₦2,056,500')).toBe(2056500);
  expect(ngn(earnings(1440000, 2.3))).toBe('₦33,120');
  expect(earnings(1960000, 2.5)).toBe(49000);
  expect(earnings(500001, 2.85)).toBe(14250.03);
});
