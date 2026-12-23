import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { isValidUuid } from 'twenty-shared/utils';

import { ApplicationRegistrationExceptionCode } from 'src/engine/core-modules/application/application-registration/application-registration.exception';
import { MAX_APPLICATION_REGISTRATION_BILLING_PRICES } from 'src/engine/core-modules/application/application-registration/constants/max-application-registration-billing-prices.constant';
import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { applyApplicationRegistrationBillingPriceChangeOrThrow } from 'src/engine/core-modules/application/application-registration/utils/apply-application-registration-billing-price-change-or-throw.util';

const PLATFORM_FEE: ApplicationBillingPrice = {
  universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003081',
  label: 'Platform fee',
  description: 'Billed once per workspace',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 1000,
  currency: 'USD',
};

const PER_ACCOUNT: ApplicationBillingPrice = {
  universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003082',
  label: 'Per connected account',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 700,
  per: 'CONNECTED_ACCOUNT',
};

const SELLABLE_PLAN_KEYS = ['PRO_V2', 'ORGANIZATION_V3'];

const PRO_TERMS = {
  planKey: BillingPlanKey.PRO_V2,
  amountCents: 700,
  freeQuantity: 2,
};

const ORGANIZATION_TERMS = {
  planKey: BillingPlanKey.ORGANIZATION_V3,
  amountCents: 0,
  freeQuantity: 0,
};

describe('applyApplicationRegistrationBillingPriceChangeOrThrow', () => {
  it('should append a created price with an assigned identifier and the recurring monthly terms', () => {
    const billingPrices = applyApplicationRegistrationBillingPriceChangeOrThrow(
      {
        sellablePlanKeys: SELLABLE_PLAN_KEYS,
        existingBillingPrices: [PLATFORM_FEE],
        change: {
          type: 'create',
          billingPrice: {
            label: '  Per member ',
            amountCents: 500,
            per: 'WORKSPACE_MEMBER',
          },
        },
      },
    );

    expect(billingPrices[0]).toEqual(PLATFORM_FEE);
    expect(isValidUuid(billingPrices[1].universalIdentifier)).toBe(true);
    expect(billingPrices[1]).toEqual({
      universalIdentifier: billingPrices[1].universalIdentifier,
      label: 'Per member',
      type: 'RECURRING',
      billingPeriod: 'MONTHLY',
      amountCents: 500,
      per: 'WORKSPACE_MEMBER',
    });
  });

  it('should update one price in place, keeping its identifier and untouched fields', () => {
    expect(
      applyApplicationRegistrationBillingPriceChangeOrThrow({
        sellablePlanKeys: SELLABLE_PLAN_KEYS,
        existingBillingPrices: [PLATFORM_FEE, PER_ACCOUNT],
        change: {
          type: 'update',
          universalIdentifier: PLATFORM_FEE.universalIdentifier,
          billingPrice: { label: 'Workspace fee', amountCents: 1500 },
        },
      }),
    ).toEqual([
      { ...PLATFORM_FEE, label: 'Workspace fee', amountCents: 1500 },
      PER_ACCOUNT,
    ]);
  });

  it('should turn an updated price into a flat price when its unit is left out', () => {
    const [billingPrice] =
      applyApplicationRegistrationBillingPriceChangeOrThrow({
        sellablePlanKeys: SELLABLE_PLAN_KEYS,
        existingBillingPrices: [PER_ACCOUNT],
        change: {
          type: 'update',
          universalIdentifier: PER_ACCOUNT.universalIdentifier,
          billingPrice: { label: PER_ACCOUNT.label, amountCents: 700 },
        },
      });

    expect(billingPrice).not.toHaveProperty('per');
  });

  it('should store the free units of a price per unit and drop them when they are set back to zero', () => {
    const [withFreeUnits] =
      applyApplicationRegistrationBillingPriceChangeOrThrow({
        sellablePlanKeys: SELLABLE_PLAN_KEYS,
        existingBillingPrices: [PER_ACCOUNT],
        change: {
          type: 'update',
          universalIdentifier: PER_ACCOUNT.universalIdentifier,
          billingPrice: {
            label: PER_ACCOUNT.label,
            amountCents: 700,
            per: 'CONNECTED_ACCOUNT',
            freeQuantity: 2,
          },
        },
      });

    expect(withFreeUnits).toEqual({ ...PER_ACCOUNT, freeQuantity: 2 });

    const [withoutFreeUnits] =
      applyApplicationRegistrationBillingPriceChangeOrThrow({
        sellablePlanKeys: SELLABLE_PLAN_KEYS,
        existingBillingPrices: [withFreeUnits],
        change: {
          type: 'update',
          universalIdentifier: PER_ACCOUNT.universalIdentifier,
          billingPrice: {
            label: PER_ACCOUNT.label,
            amountCents: 700,
            per: 'CONNECTED_ACCOUNT',
            freeQuantity: 0,
          },
        },
      });

    expect(withoutFreeUnits).toEqual(PER_ACCOUNT);
  });

  it('should reject free units on a price billed once per workspace', () => {
    expect(() =>
      applyApplicationRegistrationBillingPriceChangeOrThrow({
        sellablePlanKeys: SELLABLE_PLAN_KEYS,
        existingBillingPrices: [],
        change: {
          type: 'create',
          billingPrice: { label: 'Flat', amountCents: 100, freeQuantity: 2 },
        },
      }),
    ).toThrow(
      expect.objectContaining({
        code: ApplicationRegistrationExceptionCode.INVALID_INPUT,
      }),
    );
  });

  it('should delete only the targeted price', () => {
    expect(
      applyApplicationRegistrationBillingPriceChangeOrThrow({
        sellablePlanKeys: SELLABLE_PLAN_KEYS,
        existingBillingPrices: [PLATFORM_FEE, PER_ACCOUNT],
        change: {
          type: 'delete',
          universalIdentifier: PLATFORM_FEE.universalIdentifier,
        },
      }),
    ).toEqual([PER_ACCOUNT]);
  });

  it.each(['update', 'delete'] as const)(
    'should reject a %s of a price the registration does not have',
    (type) => {
      expect(() =>
        applyApplicationRegistrationBillingPriceChangeOrThrow({
          sellablePlanKeys: SELLABLE_PLAN_KEYS,
          existingBillingPrices: [PLATFORM_FEE],
          change: {
            type,
            universalIdentifier: PER_ACCOUNT.universalIdentifier,
            billingPrice: { label: 'Forged', amountCents: 100 },
          },
        }),
      ).toThrow(
        expect.objectContaining({
          code: ApplicationRegistrationExceptionCode.INVALID_INPUT,
        }),
      );
    },
  );

  it('should store the terms of each plan, keyed by plan', () => {
    const [billingPrice] =
      applyApplicationRegistrationBillingPriceChangeOrThrow({
        sellablePlanKeys: SELLABLE_PLAN_KEYS,
        existingBillingPrices: [PER_ACCOUNT],
        change: {
          type: 'update',
          universalIdentifier: PER_ACCOUNT.universalIdentifier,
          billingPrice: {
            label: PER_ACCOUNT.label,
            amountCents: 700,
            per: 'CONNECTED_ACCOUNT',
            planOverrides: [PRO_TERMS, ORGANIZATION_TERMS],
          },
        },
      });

    expect(billingPrice.planOverrides).toEqual({
      PRO_V2: { amountCents: 700, freeQuantity: 2 },
      ORGANIZATION_V3: { amountCents: 0 },
    });
  });

  it('should bill every plan the same again once the terms per plan are left out', () => {
    const [billingPrice] =
      applyApplicationRegistrationBillingPriceChangeOrThrow({
        sellablePlanKeys: SELLABLE_PLAN_KEYS,
        existingBillingPrices: [
          { ...PER_ACCOUNT, planOverrides: { PRO_V2: { amountCents: 500 } } },
        ],
        change: {
          type: 'update',
          universalIdentifier: PER_ACCOUNT.universalIdentifier,
          billingPrice: {
            label: PER_ACCOUNT.label,
            amountCents: 700,
            per: 'CONNECTED_ACCOUNT',
            planOverrides: [],
          },
        },
      });

    expect(billingPrice).toEqual(PER_ACCOUNT);
  });

  it.each([
    [
      'a plan the server does not sell',
      [
        PRO_TERMS,
        ORGANIZATION_TERMS,
        { planKey: BillingPlanKey.ENTERPRISE, amountCents: 100 },
      ],
    ],
    ['a sold plan left without terms', [PRO_TERMS]],
    ['a plan listed twice', [PRO_TERMS, PRO_TERMS, ORGANIZATION_TERMS]],
  ])('should reject terms per plan with %s', (_, planOverrides) => {
    expect(() =>
      applyApplicationRegistrationBillingPriceChangeOrThrow({
        sellablePlanKeys: SELLABLE_PLAN_KEYS,
        existingBillingPrices: [],
        change: {
          type: 'create',
          billingPrice: {
            label: 'Per member',
            amountCents: 700,
            per: 'WORKSPACE_MEMBER',
            planOverrides,
          },
        },
      }),
    ).toThrow(
      expect.objectContaining({
        code: ApplicationRegistrationExceptionCode.INVALID_INPUT,
      }),
    );
  });

  it('should reject free units of a plan on a price billed once per workspace', () => {
    expect(() =>
      applyApplicationRegistrationBillingPriceChangeOrThrow({
        sellablePlanKeys: SELLABLE_PLAN_KEYS,
        existingBillingPrices: [],
        change: {
          type: 'create',
          billingPrice: {
            label: 'Flat',
            amountCents: 100,
            planOverrides: [PRO_TERMS, ORGANIZATION_TERMS],
          },
        },
      }),
    ).toThrow(
      expect.objectContaining({
        code: ApplicationRegistrationExceptionCode.INVALID_INPUT,
      }),
    );
  });

  it('should reject a created price beyond the maximum number of prices', () => {
    expect(() =>
      applyApplicationRegistrationBillingPriceChangeOrThrow({
        sellablePlanKeys: SELLABLE_PLAN_KEYS,
        existingBillingPrices: Array.from(
          { length: MAX_APPLICATION_REGISTRATION_BILLING_PRICES },
          (_, index) => ({
            ...PLATFORM_FEE,
            universalIdentifier: `20202020-6b0e-4b1e-9d3a-0000000032${String(index).padStart(2, '0')}`,
          }),
        ),
        change: {
          type: 'create',
          billingPrice: { label: 'One too many', amountCents: 100 },
        },
      }),
    ).toThrow(
      expect.objectContaining({
        code: ApplicationRegistrationExceptionCode.INVALID_INPUT,
      }),
    );
  });

  it('should let a registration holding more than the maximum delete a price', () => {
    const existingBillingPrices = Array.from(
      { length: MAX_APPLICATION_REGISTRATION_BILLING_PRICES + 2 },
      (_, index) => ({
        ...PLATFORM_FEE,
        universalIdentifier: `20202020-6b0e-4b1e-9d3a-0000000033${String(index).padStart(2, '0')}`,
      }),
    );

    expect(
      applyApplicationRegistrationBillingPriceChangeOrThrow({
        sellablePlanKeys: SELLABLE_PLAN_KEYS,
        existingBillingPrices,
        change: {
          type: 'delete',
          universalIdentifier: existingBillingPrices[0].universalIdentifier,
        },
      }),
    ).toEqual(existingBillingPrices.slice(1));
  });
});
