import { buildApplicationRegistrationOperationAmountFormValues } from '@/settings/applications/utils/buildApplicationRegistrationOperationAmountFormValues';

describe('buildApplicationRegistrationOperationAmountFormValues', () => {
  it('should show micro-credits as credits, an unset amount as empty, and keep the pending state', () => {
    expect(
      buildApplicationRegistrationOperationAmountFormValues([
        {
          operation: 'enrichPerson',
          label: 'Person enrichment',
          creditsPerUnitMicro: 50_000,
          isPending: false,
        },
        {
          operation: 'enrichCompany',
          label: 'Company enrichment',
          creditsPerUnitMicro: null,
          isPending: false,
        },
        {
          operation: 'enrichLead',
          label: 'enrichLead',
          creditsPerUnitMicro: 200_000,
          isPending: true,
        },
      ]),
    ).toEqual([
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
        operation: 'enrichLead',
        label: 'enrichLead',
        credits: '0.2',
        isPending: true,
      },
    ]);
  });
});
