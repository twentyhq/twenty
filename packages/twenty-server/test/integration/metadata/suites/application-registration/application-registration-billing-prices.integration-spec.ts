import { insertApplicationRegistrationWithVariable } from 'test/integration/metadata/suites/application-registration/utils/insert-application-registration-with-variable.util';
import { updateApplicationRegistrationBilling } from 'test/integration/metadata/suites/application-registration/utils/update-application-registration-billing.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isValidUuid } from 'twenty-shared/utils';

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

describe('Application registration billing prices', () => {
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
        name: 'Registration Billing Target',
      }));
  });

  afterEach(async () => {
    await globalThis.testDataSource.query(
      `DELETE FROM core."applicationRegistration" WHERE id = $1`,
      [applicationRegistrationId],
    );
  });

  it('should store a new price under an identifier the server assigns', async () => {
    const { data } = await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingPrices: [
          { label: 'Per member', amountCents: 500, per: 'WORKSPACE_MEMBER' },
        ],
      },
    });

    const [billingPrice] =
      data.updateApplicationRegistrationBilling.billingPrices;

    expect(isValidUuid(billingPrice.universalIdentifier)).toBe(true);
    expect(billingPrice).toEqual({
      universalIdentifier: billingPrice.universalIdentifier,
      label: 'Per member',
      type: 'RECURRING',
      billingPeriod: 'MONTHLY',
      amountCents: 500,
      currency: 'USD',
      per: 'WORKSPACE_MEMBER',
    });
    expect(await findStoredBillingPrices(applicationRegistrationId)).toEqual([
      {
        universalIdentifier: billingPrice.universalIdentifier,
        label: 'Per member',
        type: 'RECURRING',
        billingPeriod: 'MONTHLY',
        amountCents: 500,
        per: 'WORKSPACE_MEMBER',
      },
    ]);
  });

  it('should keep the identifier of a price whose amount changes, and drop the prices left out', async () => {
    const { data: created } = await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingPrices: [
          { label: 'Platform fee', amountCents: 1000 },
          { label: 'Per member', amountCents: 500, per: 'WORKSPACE_MEMBER' },
        ],
      },
    });

    const [platformFee] =
      created.updateApplicationRegistrationBilling.billingPrices;

    await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingPrices: [
          {
            universalIdentifier: platformFee.universalIdentifier,
            label: 'Platform fee',
            amountCents: 1500,
          },
        ],
      },
    });

    expect(await findStoredBillingPrices(applicationRegistrationId)).toEqual([
      {
        universalIdentifier: platformFee.universalIdentifier,
        label: 'Platform fee',
        type: 'RECURRING',
        billingPeriod: 'MONTHLY',
        amountCents: 1500,
      },
    ]);
  });

  it('should reject a price identifier the registration does not have', async () => {
    const { errors } = await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingPrices: [
          {
            universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003061',
            label: 'Forged',
            amountCents: 100,
          },
        ],
      },
      expectToFail: true,
    });

    expect(errors).toHaveLength(1);
    expect(await findStoredBillingPrices(applicationRegistrationId)).toBeNull();
  });

  it('should reject the update while registration pricing is not enabled', async () => {
    await setRegistrationPricingEnabled(false);

    const { errors } = await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingPrices: [{ label: 'Platform fee', amountCents: 1000 }],
      },
      expectToFail: true,
    });

    await setRegistrationPricingEnabled(true);

    expect(errors).toHaveLength(1);
    expect(errors[0].extensions.code).toBe('FORBIDDEN');
    expect(await findStoredBillingPrices(applicationRegistrationId)).toBeNull();
  });

  it('should reject an amount above the maximum', async () => {
    const { errors } = await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingPrices: [{ label: 'Too much', amountCents: 100_000_000 }],
      },
      expectToFail: true,
    });

    expect(errors).toHaveLength(1);
    expect(await findStoredBillingPrices(applicationRegistrationId)).toBeNull();
  });
});
