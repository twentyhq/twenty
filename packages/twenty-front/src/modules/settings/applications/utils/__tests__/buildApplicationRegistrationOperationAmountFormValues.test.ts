import { buildApplicationRegistrationOperationAmountFormValues } from '@/settings/applications/utils/buildApplicationRegistrationOperationAmountFormValues';

describe('buildApplicationRegistrationOperationAmountFormValues', () => {
  it('should show micro-credits as credits and an unset amount as empty', () => {
    expect(
      buildApplicationRegistrationOperationAmountFormValues([
        {
          operation: 'enrichPerson',
          label: 'Person enrichment',
          creditsPerUnitMicro: 50_000,
        },
        {
          operation: 'enrichCompany',
          label: 'Company enrichment',
          creditsPerUnitMicro: null,
        },
      ]),
    ).toEqual([
      {
        operation: 'enrichPerson',
        label: 'Person enrichment',
        credits: '0.05',
      },
      { operation: 'enrichCompany', label: 'Company enrichment', credits: '' },
    ]);
  });
});
