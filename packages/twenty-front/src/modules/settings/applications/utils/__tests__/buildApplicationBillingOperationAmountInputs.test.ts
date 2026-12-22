import { buildApplicationBillingOperationAmountInputs } from '@/settings/applications/utils/buildApplicationBillingOperationAmountInputs';

describe('buildApplicationBillingOperationAmountInputs', () => {
  it('should convert credits to micro-credits and leave out the operations with no amount', () => {
    expect(
      buildApplicationBillingOperationAmountInputs([
        {
          operation: 'enrichPerson',
          label: 'Person enrichment',
          credits: '0.05',
          isPending: false,
        },
        {
          operation: 'enrichCompany',
          label: 'Company enrichment',
          credits: '',
          isPending: false,
        },
        {
          operation: 'freeLookup',
          label: 'Free lookup',
          credits: '0',
          isPending: false,
        },
        {
          operation: 'enrichLead',
          label: '',
          credits: '0.2',
          isPending: true,
        },
      ]),
    ).toEqual([
      { operation: 'enrichPerson', creditsPerUnitMicro: 50_000 },
      { operation: 'freeLookup', creditsPerUnitMicro: 0 },
      { operation: 'enrichLead', creditsPerUnitMicro: 200_000 },
    ]);
  });
});
