import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { updateApplicationRegistrationBilling } from 'test/integration/metadata/suites/application-registration/utils/update-application-registration-billing.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { type BillableOperations } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';

const APPLICATION_UNIVERSAL_IDENTIFIER = '20202020-6b0e-4b1e-9d3a-000000003081';
const ROLE_UNIVERSAL_IDENTIFIER = '20202020-6b0e-4b1e-9d3a-000000003082';

const setRegistrationPricingEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_APPLICATION_REGISTRATION_PRICING_ENABLED,
    value,
    expectToFail: false,
  });

const syncDevelopmentApplication = async (operations: BillableOperations) => {
  const manifest = buildBaseManifest({
    appId: APPLICATION_UNIVERSAL_IDENTIFIER,
    roleId: ROLE_UNIVERSAL_IDENTIFIER,
  });

  await syncApplication({
    manifest: {
      ...manifest,
      application: { ...manifest.application, billing: { operations } },
    },
    expectToFail: false,
  });
};

const setRegistrationOperationAmounts = async (
  billingOperationAmounts: { operation: string; creditsPerUnitMicro: number }[],
) => {
  const [registration] = await globalThis.testDataSource.query(
    `SELECT id FROM core."applicationRegistration" WHERE "universalIdentifier" = $1`,
    [APPLICATION_UNIVERSAL_IDENTIFIER],
  );

  await updateApplicationRegistrationBilling({
    input: { id: registration.id, billingOperationAmounts },
  });
};

const findDevelopmentApplicationOperationAmounts = async (): Promise<Record<
  string,
  { creditsPerUnitMicro: number }
> | null> => {
  const [application] = await globalThis.testDataSource.query(
    `SELECT "acceptedBillingOperationAmounts"
     FROM core."application"
     WHERE "universalIdentifier" = $1 AND "deletedAt" IS NULL`,
    [APPLICATION_UNIVERSAL_IDENTIFIER],
  );

  return application.acceptedBillingOperationAmounts;
};

describe('Development application billing operation amounts', () => {
  beforeAll(async () => {
    await setRegistrationPricingEnabled(true);
  });

  afterAll(async () => {
    await setRegistrationPricingEnabled(false);
  });

  beforeEach(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      name: 'Development billing operation amounts',
      description: 'Application synced from a local source',
      sourcePath: 'development-billing-operation-amounts',
    });
  });

  afterEach(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });
  });

  it('should follow the amount of the registration at every sync', async () => {
    await setRegistrationOperationAmounts([
      { operation: 'enrichPerson', creditsPerUnitMicro: 50000 },
    ]);
    await syncDevelopmentApplication({
      enrichPerson: { label: 'Person enrichment' },
    });

    expect(await findDevelopmentApplicationOperationAmounts()).toEqual({
      enrichPerson: { creditsPerUnitMicro: 50000 },
    });

    await setRegistrationOperationAmounts([
      { operation: 'enrichPerson', creditsPerUnitMicro: 90000 },
    ]);
    await syncDevelopmentApplication({
      enrichPerson: { label: 'Person enrichment' },
    });

    expect(await findDevelopmentApplicationOperationAmounts()).toEqual({
      enrichPerson: { creditsPerUnitMicro: 90000 },
    });
  });

  it('should drop the amount of an operation the manifest no longer declares', async () => {
    await setRegistrationOperationAmounts([
      { operation: 'enrichPerson', creditsPerUnitMicro: 50000 },
    ]);
    await syncDevelopmentApplication({
      enrichPerson: { label: 'Person enrichment' },
    });
    await syncDevelopmentApplication({
      enrichCompany: { label: 'Company enrichment' },
    });

    expect(await findDevelopmentApplicationOperationAmounts()).toEqual({});
  });

  it('should hold no amount while registration pricing is not enabled', async () => {
    await setRegistrationOperationAmounts([
      { operation: 'enrichPerson', creditsPerUnitMicro: 50000 },
    ]);
    await setRegistrationPricingEnabled(false);

    try {
      await syncDevelopmentApplication({
        enrichPerson: { label: 'Person enrichment' },
      });

      expect(await findDevelopmentApplicationOperationAmounts()).toBeNull();
    } finally {
      await setRegistrationPricingEnabled(true);
    }
  });
});
