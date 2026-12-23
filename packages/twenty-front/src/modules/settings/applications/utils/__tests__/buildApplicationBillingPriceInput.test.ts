import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';
import { buildApplicationBillingPriceInput } from '@/settings/applications/utils/buildApplicationBillingPriceInput';

describe('buildApplicationBillingPriceInput', () => {
  it('should trim the label and convert the amount to cents', () => {
    expect(
      buildApplicationBillingPriceInput({
        label: ' Per member ',
        amount: '19.99',
        per: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
      }),
    ).toEqual({
      label: 'Per member',
      amountCents: 1999,
      per: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
    });
  });

  it('should omit the unit of a flat price', () => {
    expect(
      buildApplicationBillingPriceInput({
        label: 'Platform fee',
        amount: '10',
        per: null,
      }),
    ).toEqual({ label: 'Platform fee', amountCents: 1000 });
  });
});
