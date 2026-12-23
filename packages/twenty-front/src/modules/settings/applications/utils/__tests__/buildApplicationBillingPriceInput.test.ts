import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';
import { buildApplicationBillingPriceInput } from '@/settings/applications/utils/buildApplicationBillingPriceInput';

describe('buildApplicationBillingPriceInput', () => {
  it('should trim the label, convert the amount to cents and send the free units', () => {
    expect(
      buildApplicationBillingPriceInput({
        label: ' Per member ',
        amount: '19.99',
        per: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
        freeQuantity: '2',
      }),
    ).toEqual({
      label: 'Per member',
      amountCents: 1999,
      per: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
      freeQuantity: 2,
    });
  });

  it('should send zero free units when the field is left empty', () => {
    expect(
      buildApplicationBillingPriceInput({
        label: 'Per account',
        amount: '7',
        per: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
        freeQuantity: '',
      }),
    ).toMatchObject({ freeQuantity: 0 });
  });

  it('should omit the unit and the free units of a flat price', () => {
    expect(
      buildApplicationBillingPriceInput({
        label: 'Platform fee',
        amount: '10',
        per: null,
        freeQuantity: '3',
      }),
    ).toEqual({ label: 'Platform fee', amountCents: 1000 });
  });
});
