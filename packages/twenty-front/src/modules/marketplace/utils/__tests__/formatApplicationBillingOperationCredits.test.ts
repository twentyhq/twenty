import { NumberFormat } from '@/localization/constants/NumberFormat';
import { formatApplicationBillingOperationCredits } from '@/marketplace/utils/formatApplicationBillingOperationCredits';

describe('formatApplicationBillingOperationCredits', () => {
  it('converts micro-credits to credits without trailing zeros', () => {
    expect(
      formatApplicationBillingOperationCredits({
        creditsPerUnitMicro: 50_000,
        numberFormat: NumberFormat.COMMAS_AND_DOT,
      }),
    ).toBe('0.05 credits');
  });

  it('keeps the smallest amount a charge can hold', () => {
    expect(
      formatApplicationBillingOperationCredits({
        creditsPerUnitMicro: 1,
        numberFormat: NumberFormat.COMMAS_AND_DOT,
      }),
    ).toBe('0.000001 credits');
  });

  it('uses the singular for exactly one credit', () => {
    expect(
      formatApplicationBillingOperationCredits({
        creditsPerUnitMicro: 1_000_000,
        numberFormat: NumberFormat.COMMAS_AND_DOT,
      }),
    ).toBe('1 credit');
  });

  it('follows the number format of the workspace member', () => {
    expect(
      formatApplicationBillingOperationCredits({
        creditsPerUnitMicro: 1_500_500_000,
        numberFormat: NumberFormat.DOTS_AND_COMMA,
      }),
    ).toBe('1.500,5 credits');
  });
});
