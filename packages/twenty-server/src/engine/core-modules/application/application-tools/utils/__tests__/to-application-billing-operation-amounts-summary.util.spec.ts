import { toApplicationBillingOperationAmountsSummary } from 'src/engine/core-modules/application/application-tools/utils/to-application-billing-operation-amounts-summary.util';

describe('toApplicationBillingOperationAmountsSummary', () => {
  it('should leave the field out for an application declaring no operation', () => {
    expect(toApplicationBillingOperationAmountsSummary([])).toEqual({});
  });

  it('should keep the label and amount of each declared operation', () => {
    expect(
      toApplicationBillingOperationAmountsSummary([
        { label: 'Person enrichment', creditsPerUnitMicro: 50000 },
        { label: 'Meeting recording', creditsPerUnitMicro: null },
      ]),
    ).toEqual({
      billingOperationAmounts: [
        { label: 'Person enrichment', creditsPerUnitMicro: 50000 },
        { label: 'Meeting recording', creditsPerUnitMicro: null },
      ],
    });
  });
});
