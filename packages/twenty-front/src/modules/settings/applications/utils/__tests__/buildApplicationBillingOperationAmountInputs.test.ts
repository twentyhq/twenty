import { buildApplicationBillingOperationAmountInputs } from '@/settings/applications/utils/buildApplicationBillingOperationAmountInputs';
import { ApplicationBillingOperationAmountStatus } from '~/generated-metadata/graphql';

describe('buildApplicationBillingOperationAmountInputs', () => {
  it('should convert credits to micro-credits and leave out the operations with no amount', () => {
    expect(
      buildApplicationBillingOperationAmountInputs([
        {
          operation: 'enrichPerson',
          label: 'Person enrichment',
          credits: '0.05',
          status: ApplicationBillingOperationAmountStatus.DECLARED,
        },
        {
          operation: 'enrichCompany',
          label: 'Company enrichment',
          credits: '',
          status: ApplicationBillingOperationAmountStatus.DECLARED,
        },
        {
          operation: 'freeLookup',
          label: 'Free lookup',
          credits: '0',
          status: ApplicationBillingOperationAmountStatus.DECLARED,
        },
        {
          operation: 'enrichLead',
          label: '',
          credits: '0.2',
          status: ApplicationBillingOperationAmountStatus.PENDING,
        },
      ]),
    ).toEqual([
      { operation: 'enrichPerson', creditsPerUnitMicro: 50_000 },
      { operation: 'freeLookup', creditsPerUnitMicro: 0 },
      { operation: 'enrichLead', creditsPerUnitMicro: 200_000 },
    ]);
  });
});
