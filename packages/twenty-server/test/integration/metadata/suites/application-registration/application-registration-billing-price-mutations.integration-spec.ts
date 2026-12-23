import { createApplicationRegistrationBillingPrice } from 'test/integration/metadata/suites/application-registration/utils/create-application-registration-billing-price.util';
import { deleteApplicationRegistrationBillingPrice } from 'test/integration/metadata/suites/application-registration/utils/delete-application-registration-billing-price.util';
import { updateApplicationRegistrationBillingPrice } from 'test/integration/metadata/suites/application-registration/utils/update-application-registration-billing-price.util';
import { insertApplicationRegistrationWithVariable } from 'test/integration/metadata/suites/application-registration/utils/insert-application-registration-with-variable.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isValidUuid } from 'twenty-shared/utils';

import { type ApplicationRegistrationBillingService } from 'src/engine/core-modules/application/application-registration-billing/application-registration-billing.service';
import { MAX_APPLICATION_REGISTRATION_BILLING_PRICES } from 'src/engine/core-modules/application/application-registration/constants/max-application-registration-billing-prices.constant';
import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';

const UNKNOWN_PRICE_UNIVERSAL_IDENTIFIER =
  '20202020-6b0e-4b1e-9d3a-000000003091';

const PLATFORM_FEE: ApplicationBillingPrice = {
  universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003092',
  label: 'Platform fee',
  description: 'Billed once per workspace',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 1000,
};

const PER_MEMBER: ApplicationBillingPrice = {
  universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003093',
  label: 'Per member',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 500,
  per: 'WORKSPACE_MEMBER',
};

const storeBillingPrices = ({
  applicationRegistrationId,
  billingPrices,
}: {
  applicationRegistrationId: string;
  billingPrices: ApplicationBillingPrice[];
}) =>
  globalThis.testDataSource.query(
    `UPDATE core."applicationRegistration" SET "billingPrices" = $2::jsonb WHERE id = $1`,
    [applicationRegistrationId, JSON.stringify(billingPrices)],
  );

const findStoredBillingPrices = async (
  applicationRegistrationId: string,
): Promise<ApplicationBillingPrice[] | null> => {
  const [registration] = await globalThis.testDataSource.query(
    `SELECT "billingPrices" FROM core."applicationRegistration" WHERE id = $1`,
    [applicationRegistrationId],
  );

  return registration.billingPrices;
};

const setRegistrationPricingEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_APPLICATION_REGISTRATION_PRICING_ENABLED,
    value,
    expectToFail: false,
  });

describe('Application registration billing price mutations', () => {
  let applicationRegistrationId: string;

  beforeAll(async () => {
    await setRegistrationPricingEnabled(true);
  });

  afterAll(async () => {
    await setRegistrationPricingEnabled(false);
  });

  beforeEach(async () => {
    ({ applicationRegistrationId } =
      await insertApplicationRegistrationWithVariable({
        name: 'Registration Billing Price Target',
      }));
  });

  afterEach(async () => {
    await globalThis.testDataSource.query(
      `DELETE FROM core."applicationRegistration" WHERE id = $1`,
      [applicationRegistrationId],
    );
  });

  it('should add a price under an identifier the server assigns and keep the stored ones', async () => {
    await storeBillingPrices({
      applicationRegistrationId,
      billingPrices: [PLATFORM_FEE],
    });

    const { data } = await createApplicationRegistrationBillingPrice({
      input: {
        applicationRegistrationId,
        label: '  Per member ',
        amountCents: 500,
        per: 'WORKSPACE_MEMBER',
      },
    });

    const createdBillingPrice =
      data.createApplicationRegistrationBillingPrice.billingPrices[1];

    expect(isValidUuid(createdBillingPrice.universalIdentifier)).toBe(true);
    expect(await findStoredBillingPrices(applicationRegistrationId)).toEqual([
      PLATFORM_FEE,
      {
        universalIdentifier: createdBillingPrice.universalIdentifier,
        label: 'Per member',
        type: 'RECURRING',
        billingPeriod: 'MONTHLY',
        amountCents: 500,
        per: 'WORKSPACE_MEMBER',
      },
    ]);
  });

  it('should store the free units of a price billed per unit and return them', async () => {
    const { data } = await createApplicationRegistrationBillingPrice({
      input: {
        applicationRegistrationId,
        label: 'Per member',
        amountCents: 500,
        per: 'WORKSPACE_MEMBER',
        freeQuantity: 2,
      },
    });

    expect(
      data.createApplicationRegistrationBillingPrice.billingPrices,
    ).toMatchObject([{ per: 'WORKSPACE_MEMBER', freeQuantity: 2 }]);
    expect(
      await findStoredBillingPrices(applicationRegistrationId),
    ).toMatchObject([{ per: 'WORKSPACE_MEMBER', freeQuantity: 2 }]);
  });

  it('should reject free units on a price billed once per workspace', async () => {
    const { errors } = await createApplicationRegistrationBillingPrice({
      input: {
        applicationRegistrationId,
        label: 'Platform fee',
        amountCents: 1000,
        freeQuantity: 2,
      },
      expectToFail: true,
    });

    expect(errors).toBeDefined();
    expect(await findStoredBillingPrices(applicationRegistrationId)).toBeNull();
  });

  describe('with terms set per plan', () => {
    let findSellablePlanKeysSpy: jest.SpyInstance;

    beforeEach(() => {
      findSellablePlanKeysSpy = jest
        .spyOn(
          getAppProviderByClassName<ApplicationRegistrationBillingService>(
            'ApplicationRegistrationBillingService',
          ),
          'findSellablePlanKeys',
        )
        .mockReturnValue([BillingPlanKey.PRO, BillingPlanKey.ENTERPRISE]);
    });

    afterEach(() => {
      findSellablePlanKeysSpy.mockRestore();
    });

    it('should store the terms of every plan the server sells and return them', async () => {
      const { data } = await createApplicationRegistrationBillingPrice({
        input: {
          applicationRegistrationId,
          label: 'Per member',
          amountCents: 700,
          per: 'WORKSPACE_MEMBER',
          freeQuantity: 2,
          planOverrides: [
            { planKey: BillingPlanKey.PRO, amountCents: 700, freeQuantity: 2 },
            { planKey: BillingPlanKey.ENTERPRISE, amountCents: 0 },
          ],
        },
        expectToFail: false,
      });

      expect(
        data.createApplicationRegistrationBillingPrice.billingPrices,
      ).toMatchObject([
        {
          amountCents: 700,
          freeQuantity: 2,
          planOverrides: [
            { planKey: 'PRO', amountCents: 700, freeQuantity: 2 },
            { planKey: 'ENTERPRISE', amountCents: 0, freeQuantity: null },
          ],
        },
      ]);
      expect(
        await findStoredBillingPrices(applicationRegistrationId),
      ).toMatchObject([
        {
          planOverrides: {
            PRO: { amountCents: 700, freeQuantity: 2 },
            ENTERPRISE: { amountCents: 0 },
          },
        },
      ]);
    });

    it('should reject terms per plan that leave out a plan the server sells', async () => {
      const { errors } = await createApplicationRegistrationBillingPrice({
        input: {
          applicationRegistrationId,
          label: 'Per member',
          amountCents: 700,
          per: 'WORKSPACE_MEMBER',
          planOverrides: [{ planKey: BillingPlanKey.PRO, amountCents: 700 }],
        },
        expectToFail: true,
      });

      expect(errors).toBeDefined();
      expect(
        await findStoredBillingPrices(applicationRegistrationId),
      ).toBeNull();
    });

    it('should reject terms for a plan the server does not sell', async () => {
      findSellablePlanKeysSpy.mockReturnValue([]);

      const { errors } = await createApplicationRegistrationBillingPrice({
        input: {
          applicationRegistrationId,
          label: 'Per member',
          amountCents: 700,
          per: 'WORKSPACE_MEMBER',
          planOverrides: [{ planKey: BillingPlanKey.PRO, amountCents: 700 }],
        },
        expectToFail: true,
      });

      expect(errors).toBeDefined();
      expect(
        await findStoredBillingPrices(applicationRegistrationId),
      ).toBeNull();
    });
  });

  it('should keep every price added at the same time', async () => {
    const labels = ['First', 'Second', 'Third', 'Fourth', 'Fifth'];

    await Promise.all(
      labels.map((label) =>
        createApplicationRegistrationBillingPrice({
          input: { applicationRegistrationId, label, amountCents: 100 },
        }),
      ),
    );

    const storedBillingPrices = await findStoredBillingPrices(
      applicationRegistrationId,
    );

    expect(storedBillingPrices?.map(({ label }) => label).sort()).toEqual(
      [...labels].sort(),
    );
  });

  it('should change one price, keep its identifier and leave the other prices untouched', async () => {
    await storeBillingPrices({
      applicationRegistrationId,
      billingPrices: [PLATFORM_FEE, PER_MEMBER],
    });

    await updateApplicationRegistrationBillingPrice({
      input: {
        applicationRegistrationId,
        universalIdentifier: PLATFORM_FEE.universalIdentifier,
        label: 'Workspace fee',
        amountCents: 1500,
        per: 'CONNECTED_ACCOUNT',
      },
    });

    expect(await findStoredBillingPrices(applicationRegistrationId)).toEqual([
      {
        ...PLATFORM_FEE,
        label: 'Workspace fee',
        amountCents: 1500,
        per: 'CONNECTED_ACCOUNT',
      },
      PER_MEMBER,
    ]);
  });

  it('should delete one price and leave the other prices untouched', async () => {
    await storeBillingPrices({
      applicationRegistrationId,
      billingPrices: [PLATFORM_FEE, PER_MEMBER],
    });

    const { data } = await deleteApplicationRegistrationBillingPrice({
      input: {
        applicationRegistrationId,
        universalIdentifier: PLATFORM_FEE.universalIdentifier,
      },
    });

    expect(
      data.deleteApplicationRegistrationBillingPrice.billingPrices,
    ).toHaveLength(1);
    expect(await findStoredBillingPrices(applicationRegistrationId)).toEqual([
      PER_MEMBER,
    ]);
  });

  it('should reject an update or a delete of a price the registration does not have', async () => {
    await storeBillingPrices({
      applicationRegistrationId,
      billingPrices: [PLATFORM_FEE],
    });

    const { errors: updateErrors } =
      await updateApplicationRegistrationBillingPrice({
        input: {
          applicationRegistrationId,
          universalIdentifier: UNKNOWN_PRICE_UNIVERSAL_IDENTIFIER,
          label: 'Forged',
          amountCents: 100,
        },
        expectToFail: true,
      });
    const { errors: deleteErrors } =
      await deleteApplicationRegistrationBillingPrice({
        input: {
          applicationRegistrationId,
          universalIdentifier: UNKNOWN_PRICE_UNIVERSAL_IDENTIFIER,
        },
        expectToFail: true,
      });

    expect(updateErrors).toHaveLength(1);
    expect(deleteErrors).toHaveLength(1);
    expect(await findStoredBillingPrices(applicationRegistrationId)).toEqual([
      PLATFORM_FEE,
    ]);
  });

  it('should reject a price added beyond the maximum number of prices', async () => {
    const billingPrices = Array.from(
      { length: MAX_APPLICATION_REGISTRATION_BILLING_PRICES },
      (_, index): ApplicationBillingPrice => ({
        ...PLATFORM_FEE,
        universalIdentifier: `20202020-6b0e-4b1e-9d3a-0000000031${String(index).padStart(2, '0')}`,
      }),
    );

    await storeBillingPrices({ applicationRegistrationId, billingPrices });

    const { errors } = await createApplicationRegistrationBillingPrice({
      input: {
        applicationRegistrationId,
        label: 'One too many',
        amountCents: 100,
      },
      expectToFail: true,
    });

    expect(errors).toHaveLength(1);
    expect(await findStoredBillingPrices(applicationRegistrationId)).toEqual(
      billingPrices,
    );
  });

  it('should reject an amount above the maximum', async () => {
    const { errors } = await createApplicationRegistrationBillingPrice({
      input: {
        applicationRegistrationId,
        label: 'Too much',
        amountCents: 100_000_000,
      },
      expectToFail: true,
    });

    expect(errors).toHaveLength(1);
    expect(await findStoredBillingPrices(applicationRegistrationId)).toBeNull();
  });

  it('should reject a price change while registration pricing is not enabled', async () => {
    await setRegistrationPricingEnabled(false);

    const { errors } = await createApplicationRegistrationBillingPrice({
      input: {
        applicationRegistrationId,
        label: 'Platform fee',
        amountCents: 1000,
      },
      expectToFail: true,
    });

    await setRegistrationPricingEnabled(true);

    expect(errors).toHaveLength(1);
    expect(errors[0].extensions.code).toBe('FORBIDDEN');
    expect(await findStoredBillingPrices(applicationRegistrationId)).toBeNull();
  });
});
