import { isValidApplicationBillingPriceFreeQuantity } from '@/settings/applications/utils/isValidApplicationBillingPriceFreeQuantity';

describe('isValidApplicationBillingPriceFreeQuantity', () => {
  it.each(['', '0', '2', '999999999'])('should accept "%s"', (value) => {
    expect(isValidApplicationBillingPriceFreeQuantity(value)).toBe(true);
  });

  it.each(['-1', '1.5', 'two', '1000000000', ' 2'])(
    'should reject "%s"',
    (value) => {
      expect(isValidApplicationBillingPriceFreeQuantity(value)).toBe(false);
    },
  );
});
