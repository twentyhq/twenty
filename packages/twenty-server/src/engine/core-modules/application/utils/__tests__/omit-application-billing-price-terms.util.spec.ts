import { type ApplicationBillingPrice } from 'twenty-shared/application';

import { omitApplicationBillingPriceTerms } from 'src/engine/core-modules/application/utils/omit-application-billing-price-terms.util';

const MEMBER_PRICE: ApplicationBillingPrice = {
  universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003081',
  label: 'Per member',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 700,
  per: 'WORKSPACE_MEMBER',
};

describe('omitApplicationBillingPriceTerms', () => {
  it('should drop the free units a manifest declares', () => {
    expect(
      omitApplicationBillingPriceTerms([{ ...MEMBER_PRICE, freeQuantity: 2 }]),
    ).toEqual([MEMBER_PRICE]);
  });

  it('should drop the terms per plan a manifest declares', () => {
    expect(
      omitApplicationBillingPriceTerms([
        { ...MEMBER_PRICE, planOverrides: { PRO: { amountCents: 500 } } },
      ]),
    ).toEqual([MEMBER_PRICE]);
  });

  it('should leave a manifest without prices as is', () => {
    expect(omitApplicationBillingPriceTerms(undefined)).toBeUndefined();
  });

  it('should return invalid prices untouched for the caller to reject', () => {
    const invalidPrices = [{ ...MEMBER_PRICE, amountCents: -1 }];

    expect(omitApplicationBillingPriceTerms(invalidPrices)).toBe(invalidPrices);
  });
});
