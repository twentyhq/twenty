import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';
import { buildApplicationBillingPriceInputs } from '~/pages/settings/applications/utils/buildApplicationBillingPriceInputs';

describe('buildApplicationBillingPriceInputs', () => {
  it('should send a new price without identifier and convert its amount to cents', () => {
    expect(
      buildApplicationBillingPriceInputs([
        {
          universalIdentifier: null,
          label: ' Per member ',
          amount: '19.99',
          per: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
        },
      ]),
    ).toEqual([
      {
        label: 'Per member',
        amountCents: 1999,
        per: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
      },
    ]);
  });

  it('should keep the identifier of an existing price and omit the unit of a flat price', () => {
    expect(
      buildApplicationBillingPriceInputs([
        {
          universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003071',
          label: 'Platform fee',
          amount: '10',
          per: null,
        },
      ]),
    ).toEqual([
      {
        universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003071',
        label: 'Platform fee',
        amountCents: 1000,
      },
    ]);
  });
});
