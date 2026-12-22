import { buildApplicationBillingOperationAmountInputs } from '@/settings/applications/utils/buildApplicationBillingOperationAmountInputs';

describe('buildApplicationBillingOperationAmountInputs', () => {
  it('should convert credits to micro-credits and leave out the operations with no amount', () => {
    expect(
      buildApplicationBillingOperationAmountInputs([
        {
          operation: 'enrichPerson',
          label: 'Person enrichment',
          credits: '0.05',
        },
        {
          operation: 'enrichCompany',
          label: 'Company enrichment',
          credits: '',
        },
        { operation: 'freeLookup', label: 'Free lookup', credits: '0' },
      ]),
    ).toEqual([
      { operation: 'enrichPerson', creditsPerUnitMicro: 50_000 },
      { operation: 'freeLookup', creditsPerUnitMicro: 0 },
    ]);
  });
});
