import { isValidApplicationBillingOperationCredits } from '@/settings/applications/utils/isValidApplicationBillingOperationCredits';

describe('isValidApplicationBillingOperationCredits', () => {
  it.each(['', '0', '1', '0.05', '0.000001', '1000'])(
    'should accept "%s"',
    (credits) => {
      expect(isValidApplicationBillingOperationCredits(credits)).toBe(true);
    },
  );

  it.each([
    ['a negative amount', '-1'],
    ['more than six decimals', '0.0000001'],
    ['a comma separator', '0,05'],
    ['text', 'five'],
    ['an amount above the maximum', '1000.000001'],
  ])('should reject %s', (_case, credits) => {
    expect(isValidApplicationBillingOperationCredits(credits)).toBe(false);
  });
});
