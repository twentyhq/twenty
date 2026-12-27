import { buildApplicationRegistrationOperationAmountFormValues } from '@/settings/applications/utils/buildApplicationRegistrationOperationAmountFormValues';
import { ApplicationBillingOperationAmountStatus } from '~/generated-metadata/graphql';

describe('buildApplicationRegistrationOperationAmountFormValues', () => {
  it('should show micro-credits as credits, an unset amount as empty, and keep the status', () => {
    expect(
      buildApplicationRegistrationOperationAmountFormValues([
        {
          operation: 'enrichPerson',
          label: 'Person enrichment',
          creditsPerUnitMicro: 50_000,
          status: ApplicationBillingOperationAmountStatus.DECLARED,
        },
        {
          operation: 'enrichCompany',
          label: 'Company enrichment',
          creditsPerUnitMicro: null,
          status: ApplicationBillingOperationAmountStatus.DECLARED,
        },
        {
          operation: 'enrichLead',
          label: 'enrichLead',
          creditsPerUnitMicro: 200_000,
          status: ApplicationBillingOperationAmountStatus.PENDING,
        },
      ]),
    ).toEqual([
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
        operation: 'enrichLead',
        label: 'enrichLead',
        credits: '0.2',
        status: ApplicationBillingOperationAmountStatus.PENDING,
      },
    ]);
  });
});
