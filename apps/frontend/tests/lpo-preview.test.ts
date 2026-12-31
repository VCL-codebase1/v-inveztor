import { expect, test } from 'vitest';
import { previewPayout, splitPreview } from '../src/components/lpo/previewAmounts';

test('sample dollar conversion and naira order show the same payout', () => {
  const payout = previewPayout(200000, true);
  expect(payout).toEqual({
    amount: 310000000,
    financed: 248000000,
    fee: 2666000,
    discount: 7068000,
    net: 238266000,
  });
  expect(previewPayout(310000000, false)).toEqual(payout);
});
test('split preview allocates every kobo once', () => {
  expect(splitPreview(2450000, 2)).toEqual([1225000, 1225000]);
  expect(splitPreview(100, 3)).toEqual([33.34, 33.33, 33.33]);
});
