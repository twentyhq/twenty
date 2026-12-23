import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { isValidUuid } from 'twenty-shared/utils';

import { ApplicationRegistrationExceptionCode } from 'src/engine/core-modules/application/application-registration/application-registration.exception';
import { buildApplicationRegistrationBillingPricesOrThrow } from 'src/engine/core-modules/application/application-registration/utils/build-application-registration-billing-prices-or-throw.util';

const EXISTING_PRICE: ApplicationBillingPrice = {
  universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003051',
  label: 'Per connected account',
  description: 'One LinkedIn account',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 700,
  currency: 'USD',
  per: 'CONNECTED_ACCOUNT',
};

describe('buildApplicationRegistrationBillingPricesOrThrow', () => {
  it('should assign an identifier and the recurring monthly terms to a new price', () => {
    const [billingPrice] = buildApplicationRegistrationBillingPricesOrThrow({
      existingBillingPrices: [],
      billingPriceInputs: [
        { label: '  Per member ', amountCents: 500, per: 'WORKSPACE_MEMBER' },
      ],
    });

    expect(isValidUuid(billingPrice.universalIdentifier)).toBe(true);
    expect(billingPrice).toEqual({
      universalIdentifier: billingPrice.universalIdentifier,
      label: 'Per member',
      type: 'RECURRING',
      billingPeriod: 'MONTHLY',
      amountCents: 500,
      per: 'WORKSPACE_MEMBER',
    });
  });

  it('should keep the identifier and the untouched fields of an edited price', () => {
    expect(
      buildApplicationRegistrationBillingPricesOrThrow({
        existingBillingPrices: [EXISTING_PRICE],
        billingPriceInputs: [
          {
            universalIdentifier: EXISTING_PRICE.universalIdentifier,
            label: 'Per account',
            amountCents: 900,
            per: 'CONNECTED_ACCOUNT',
          },
        ],
      }),
    ).toEqual([{ ...EXISTING_PRICE, label: 'Per account', amountCents: 900 }]);
  });

  it('should turn an edited price into a flat price when its unit is removed', () => {
    const [billingPrice] = buildApplicationRegistrationBillingPricesOrThrow({
      existingBillingPrices: [EXISTING_PRICE],
      billingPriceInputs: [
        {
          universalIdentifier: EXISTING_PRICE.universalIdentifier,
          label: EXISTING_PRICE.label,
          amountCents: EXISTING_PRICE.amountCents,
        },
      ],
    });

    expect(billingPrice).not.toHaveProperty('per');
  });

  it('should drop the prices that are no longer sent', () => {
    expect(
      buildApplicationRegistrationBillingPricesOrThrow({
        existingBillingPrices: [EXISTING_PRICE],
        billingPriceInputs: [],
      }),
    ).toEqual([]);
  });

  it.each([
    {
      title: 'an identifier the registration does not have',
      billingPriceInputs: [
        {
          universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003052',
          label: 'Forged',
          amountCents: 100,
        },
      ],
    },
    {
      title: 'the same price twice',
      billingPriceInputs: [
        {
          universalIdentifier: EXISTING_PRICE.universalIdentifier,
          label: 'First',
          amountCents: 100,
        },
        {
          universalIdentifier: EXISTING_PRICE.universalIdentifier,
          label: 'Second',
          amountCents: 200,
        },
      ],
    },
    {
      title: 'a blank label',
      billingPriceInputs: [{ label: '   ', amountCents: 100 }],
    },
    {
      title: 'a zero amount',
      billingPriceInputs: [{ label: 'Free', amountCents: 0 }],
    },
  ])('should reject $title', ({ billingPriceInputs }) => {
    expect(() =>
      buildApplicationRegistrationBillingPricesOrThrow({
        existingBillingPrices: [EXISTING_PRICE],
        billingPriceInputs,
      }),
    ).toThrow(
      expect.objectContaining({
        code: ApplicationRegistrationExceptionCode.INVALID_INPUT,
      }),
    );
  });
});
