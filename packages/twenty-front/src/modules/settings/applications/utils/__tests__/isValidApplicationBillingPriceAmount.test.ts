import { isValidApplicationBillingPriceAmount } from '@/settings/applications/utils/isValidApplicationBillingPriceAmount';

describe('isValidApplicationBillingPriceAmount', () => {
  it.each(['10', '19.99', '0.5', '0.01'])('should accept %s', (amount) => {
    expect(isValidApplicationBillingPriceAmount(amount)).toBe(true);
  });

  it.each([
    ['an empty amount', ''],
    ['zero', '0'],
    ['a negative amount', '-5'],
    ['more than two decimals', '1.999'],
    ['a comma separator', '1,50'],
    ['text', 'ten'],
    ['an amount above the maximum', '100000000'],
  ])('should reject %s', (_case, amount) => {
    expect(isValidApplicationBillingPriceAmount(amount)).toBe(false);
  });
});
