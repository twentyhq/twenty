import { NumberFormat } from '@/localization/constants/NumberFormat';
import { formatApplicationBillingPriceAmount } from '@/marketplace/utils/formatApplicationBillingPriceAmount';

describe('formatApplicationBillingPriceAmount', () => {
  it('converts cents to units with two decimals and the currency prefix', () => {
    expect(
      formatApplicationBillingPriceAmount({
        amountCents: 1250,
        currency: 'USD',
        numberFormat: NumberFormat.COMMAS_AND_DOT,
      }),
    ).toBe('$12.50');
  });

  it('keeps two decimals for a whole amount', () => {
    expect(
      formatApplicationBillingPriceAmount({
        amountCents: 900,
        currency: 'usd',
        numberFormat: NumberFormat.COMMAS_AND_DOT,
      }),
    ).toBe('$9.00');
  });

  it('follows the number format of the workspace member', () => {
    expect(
      formatApplicationBillingPriceAmount({
        amountCents: 123456,
        currency: 'EUR',
        numberFormat: NumberFormat.DOTS_AND_COMMA,
      }),
    ).toBe('€1.234,56');
  });
});
