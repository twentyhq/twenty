import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';
import { buildApplicationRegistrationPriceFormValues } from '~/pages/settings/applications/utils/buildApplicationRegistrationPriceFormValues';

describe('buildApplicationRegistrationPriceFormValues', () => {
  it('should show the amount in dollars and a flat price without unit', () => {
    expect(
      buildApplicationRegistrationPriceFormValues([
        {
          universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003071',
          label: 'Platform fee',
          amountCents: 1000,
          per: null,
        },
        {
          universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003072',
          label: 'Per account',
          amountCents: 1999,
          per: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
        },
      ]),
    ).toEqual([
      {
        universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003071',
        label: 'Platform fee',
        amount: '10',
        per: null,
      },
      {
        universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003072',
        label: 'Per account',
        amount: '19.99',
        per: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
      },
    ]);
  });
});
