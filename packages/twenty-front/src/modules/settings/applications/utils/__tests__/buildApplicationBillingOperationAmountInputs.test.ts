import { buildApplicationBillingOperationAmountInputs } from '@/settings/applications/utils/buildApplicationBillingOperationAmountInputs';

describe('buildApplicationBillingOperationAmountInputs', () => {
  it('should convert credits to micro-credits and leave out the operations with no amount', () => {
    expect(
      buildApplicationBillingOperationAmountInputs([
        {
          operation: 'enrichPerson',
          credits: '0.05',
        },
        {
          operation: 'enrichCompany',
          credits: '',
        },
        {
          operation: 'freeLookup',
          credits: '0',
        },
        {
          operation: 'enrichLead',
          credits: '0.2',
        },
      ]),
    ).toEqual([
      { operation: 'enrichPerson', creditsPerUnitMicro: 50_000 },
      { operation: 'freeLookup', creditsPerUnitMicro: 0 },
      { operation: 'enrichLead', creditsPerUnitMicro: 200_000 },
    ]);
  });
});
