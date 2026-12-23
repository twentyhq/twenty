import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';
import { buildApplicationRegistrationPriceFormValues } from '@/settings/applications/utils/buildApplicationRegistrationPriceFormValues';

describe('buildApplicationRegistrationPriceFormValues', () => {
  it('should show the amount in dollars and a flat price without unit', () => {
    expect(
      buildApplicationRegistrationPriceFormValues({
        label: 'Platform fee',
        amountCents: 1000,
        per: null,
      }),
    ).toEqual({ label: 'Platform fee', amount: '10', per: null });
  });

  it('should keep the cents and the unit of a per-unit price', () => {
    expect(
      buildApplicationRegistrationPriceFormValues({
        label: 'Per account',
        amountCents: 1999,
        per: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
      }),
    ).toEqual({
      label: 'Per account',
      amount: '19.99',
      per: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
    });
  });
});
