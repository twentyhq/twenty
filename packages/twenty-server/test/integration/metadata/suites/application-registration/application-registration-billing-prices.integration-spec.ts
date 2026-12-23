import gql from 'graphql-tag';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { uploadAppTarball } from 'test/integration/metadata/suites/application/utils/upload-app-tarball.util';
import { findApplicationRegistrationByUniversalIdentifier } from 'test/integration/metadata/suites/application-registration/utils/find-application-registration-by-universal-identifier.util';
import { findManyApplicationRegistrations } from 'test/integration/metadata/suites/application-registration/utils/find-many-application-registrations.util';
import { insertApplicationRegistrationWithVariable } from 'test/integration/metadata/suites/application-registration/utils/insert-application-registration-with-variable.util';
import { updateApplicationRegistrationBilling } from 'test/integration/metadata/suites/application-registration/utils/update-application-registration-billing.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import {
  type ApplicationBillingPrice,
  type BillableOperations,
} from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isValidUuid } from 'twenty-shared/utils';

import { SEED_YCOMBINATOR_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const UPLOADED_APP_UNIVERSAL_IDENTIFIER =
  '20202020-6b0e-4b1e-9d3a-000000003071';
const UPLOADED_APP_ROLE_UNIVERSAL_IDENTIFIER =
  '20202020-6b0e-4b1e-9d3a-000000003072';

const MANIFEST_PRICE: ApplicationBillingPrice = {
  universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003073',
  label: 'Platform fee',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 1000,
};

const PERSON_ENRICHMENT_OPERATIONS: BillableOperations = {
  enrichPerson: { label: 'Person enrichment' },
};

const uploadVersionWithManifestPrice = async ({
  version,
  operations = PERSON_ENRICHMENT_OPERATIONS,
}: {
  version: string;
  operations?: BillableOperations;
}): Promise<string> => {
  const baseManifest = buildBaseManifest({
    appId: UPLOADED_APP_UNIVERSAL_IDENTIFIER,
    roleId: UPLOADED_APP_ROLE_UNIVERSAL_IDENTIFIER,
  });

  const { data } = await uploadAppTarball({
    tarballBuffer: await createAppTarball({
      'manifest.json': JSON.stringify({
        ...baseManifest,
        application: {
          ...baseManifest.application,
          billing: {
            prices: [MANIFEST_PRICE],
            operations,
          },
        },
      }),
      'package.json': JSON.stringify({
        name: 'test-registration-billing-prices',
        version,
      }),
    }),
    universalIdentifier: UPLOADED_APP_UNIVERSAL_IDENTIFIER,
  });

  return data.uploadAppTarball.id;
};

const findStoredBillingPrices = async (
  applicationRegistrationId: string,
): Promise<ApplicationBillingPrice[] | null> => {
  const [registration] = await globalThis.testDataSource.query(
    `SELECT "billingPrices" FROM core."applicationRegistration" WHERE id = $1`,
    [applicationRegistrationId],
  );

  return registration.billingPrices;
};

const findInstalledApplication = async (): Promise<{
  acceptedBillingPrices: ApplicationBillingPrice[] | null;
  acceptedBillingOperationAmounts: Record<
    string,
    { creditsPerUnitMicro: number }
  > | null;
}> => {
  const [application] = await globalThis.testDataSource.query(
    `SELECT "acceptedBillingPrices", "acceptedBillingOperationAmounts"
     FROM core."application"
     WHERE "universalIdentifier" = $1 AND "deletedAt" IS NULL`,
    [UPLOADED_APP_UNIVERSAL_IDENTIFIER],
  );

  return application;
};

const uploadVersionAndEditRegistrationPrice = async (): Promise<string> => {
  const applicationRegistrationId = await uploadVersionWithManifestPrice({
    version: '1.0.0',
  });

  await updateApplicationRegistrationBilling({
    input: {
      id: applicationRegistrationId,
      billingPrices: [
        {
          universalIdentifier: MANIFEST_PRICE.universalIdentifier,
          label: MANIFEST_PRICE.label,
          amountCents: 2500,
        },
      ],
    },
  });

  return applicationRegistrationId;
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

describe('Application registration billing prices on a manifest upload', () => {
  jest.setTimeout(120000);

  beforeAll(async () => {
    jest.useRealTimers();
    await setRegistrationPricingEnabled(true);
  });

  afterAll(async () => {
    await setRegistrationPricingEnabled(false);
    jest.useFakeTimers();
  });

  afterEach(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: UPLOADED_APP_UNIVERSAL_IDENTIFIER,
    });
  });

  it('should keep a price edited on the registration when a new version is uploaded', async () => {
    const applicationRegistrationId = await uploadVersionWithManifestPrice({
      version: '1.0.0',
    });

    await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingPrices: [
          {
            universalIdentifier: MANIFEST_PRICE.universalIdentifier,
            label: MANIFEST_PRICE.label,
            amountCents: 2500,
          },
        ],
      },
    });

    await uploadVersionWithManifestPrice({ version: '1.1.0' });

    expect(await findStoredBillingPrices(applicationRegistrationId)).toEqual([
      { ...MANIFEST_PRICE, amountCents: 2500 },
    ]);
  });

  it('should accept the price edited on the registration on install', async () => {
    await uploadVersionAndEditRegistrationPrice();

    await installApplication({
      input: { universalIdentifier: UPLOADED_APP_UNIVERSAL_IDENTIFIER },
    });

    expect((await findInstalledApplication()).acceptedBillingPrices).toEqual([
      { ...MANIFEST_PRICE, amountCents: 2500 },
    ]);
  });

  it('should accept the manifest price and no operation amount on install once the flag is turned off', async () => {
    const applicationRegistrationId =
      await uploadVersionAndEditRegistrationPrice();

    await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingOperationAmounts: [
          { operation: 'enrichPerson', creditsPerUnitMicro: 50000 },
        ],
      },
    });
    await setRegistrationPricingEnabled(false);

    try {
      await installApplication({
        input: { universalIdentifier: UPLOADED_APP_UNIVERSAL_IDENTIFIER },
      });
    } finally {
      await setRegistrationPricingEnabled(true);
    }

    const installedApplication = await findInstalledApplication();

    expect(installedApplication.acceptedBillingPrices).toEqual([
      MANIFEST_PRICE,
    ]);
    expect(installedApplication.acceptedBillingOperationAmounts).toBeNull();
  });

  it('should set an amount on a declared operation and leave the prices untouched', async () => {
    const applicationRegistrationId = await uploadVersionWithManifestPrice({
      version: '1.0.0',
    });

    const { data } = await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingOperationAmounts: [
          { operation: 'enrichPerson', creditsPerUnitMicro: 50000 },
        ],
      },
    });

    expect(data.updateApplicationRegistrationBilling).toMatchObject({
      billingPrices: [expect.objectContaining({ amountCents: 1000 })],
      billingOperationAmounts: [
        {
          operation: 'enrichPerson',
          label: 'Person enrichment',
          creditsPerUnitMicro: 50000,
          status: 'DECLARED',
        },
      ],
    });
  });

  it('should resolve the operation amounts of a registration read in the list', async () => {
    const applicationRegistrationId = await uploadVersionWithManifestPrice({
      version: '1.0.0',
    });

    await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingOperationAmounts: [
          { operation: 'enrichPerson', creditsPerUnitMicro: 50000 },
        ],
      },
    });

    const { data } = await findManyApplicationRegistrations({
      gqlFields: `
        id
        billingOperationAmounts {
          operation
          label
          creditsPerUnitMicro
          status
        }
      `,
    });

    expect(
      data.findManyApplicationRegistrations.find(
        (registration) => registration.id === applicationRegistrationId,
      ),
    ).toMatchObject({
      billingOperationAmounts: [
        {
          operation: 'enrichPerson',
          label: 'Person enrichment',
          creditsPerUnitMicro: 50000,
          status: 'DECLARED',
        },
      ],
    });
  });

  it('should store as pending an amount set ahead for an operation no version declares yet', async () => {
    const applicationRegistrationId = await uploadVersionWithManifestPrice({
      version: '1.0.0',
    });

    const { data } = await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingOperationAmounts: [
          { operation: 'enrichCompany', creditsPerUnitMicro: 50000 },
        ],
      },
    });

    expect(
      data.updateApplicationRegistrationBilling.billingOperationAmounts,
    ).toEqual([
      {
        operation: 'enrichPerson',
        label: 'Person enrichment',
        creditsPerUnitMicro: null,
        status: 'DECLARED',
      },
      {
        operation: 'enrichCompany',
        label: 'enrichCompany',
        creditsPerUnitMicro: 50000,
        status: 'PENDING',
      },
    ]);
  });

  it('should hide a pending operation from a workspace that does not own the registration', async () => {
    const applicationRegistrationId = await uploadVersionWithManifestPrice({
      version: '1.0.0',
    });

    await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingOperationAmounts: [
          { operation: 'enrichPerson', creditsPerUnitMicro: 30000 },
          { operation: 'enrichCompany', creditsPerUnitMicro: 50000 },
        ],
      },
    });
    await globalThis.testDataSource.query(
      'UPDATE core."applicationRegistration" SET "workspaceId" = $1 WHERE id = $2',
      [SEED_YCOMBINATOR_WORKSPACE_ID, applicationRegistrationId],
    );

    const { data } = await findApplicationRegistrationByUniversalIdentifier({
      input: { universalIdentifier: UPLOADED_APP_UNIVERSAL_IDENTIFIER },
      gqlFields: `
        billingOperationAmounts {
          operation
          creditsPerUnitMicro
          status
        }
      `,
    });

    expect(
      data.findApplicationRegistrationByUniversalIdentifier
        ?.billingOperationAmounts,
    ).toEqual([
      {
        operation: 'enrichPerson',
        creditsPerUnitMicro: 30000,
        status: 'DECLARED',
      },
    ]);
  });

  it('should accept an amount set ahead only once the installed version declares its operation', async () => {
    const applicationRegistrationId = await uploadVersionWithManifestPrice({
      version: '1.0.0',
    });

    await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingOperationAmounts: [
          { operation: 'enrichPerson', creditsPerUnitMicro: 50000 },
          { operation: 'enrichCompany', creditsPerUnitMicro: 120000 },
        ],
      },
    });
    await installApplication({
      input: { universalIdentifier: UPLOADED_APP_UNIVERSAL_IDENTIFIER },
    });

    expect(
      (await findInstalledApplication()).acceptedBillingOperationAmounts,
    ).toEqual({ enrichPerson: { creditsPerUnitMicro: 50000 } });

    await uploadVersionWithManifestPrice({
      version: '1.1.0',
      operations: {
        ...PERSON_ENRICHMENT_OPERATIONS,
        enrichCompany: { label: 'Company enrichment' },
      },
    });
    await installApplication({
      input: { universalIdentifier: UPLOADED_APP_UNIVERSAL_IDENTIFIER },
    });

    expect(
      (await findInstalledApplication()).acceptedBillingOperationAmounts,
    ).toEqual({
      enrichPerson: { creditsPerUnitMicro: 50000 },
      enrichCompany: { creditsPerUnitMicro: 120000 },
    });
  });

  it('should list as retired an operation the latest version dropped while a workspace is still installed on a version that declares it', async () => {
    const applicationRegistrationId = await uploadVersionWithManifestPrice({
      version: '1.0.0',
    });

    await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingOperationAmounts: [
          { operation: 'enrichPerson', creditsPerUnitMicro: 50000 },
          { operation: 'enrichCompany', creditsPerUnitMicro: 120000 },
        ],
      },
    });
    await installApplication({
      input: { universalIdentifier: UPLOADED_APP_UNIVERSAL_IDENTIFIER },
    });
    await uploadVersionWithManifestPrice({
      version: '1.1.0',
      operations: { enrichLead: { label: 'Lead enrichment' } },
    });

    const { data } = await findManyApplicationRegistrations({
      gqlFields: `
        id
        billingOperationAmounts {
          operation
          creditsPerUnitMicro
          status
        }
      `,
    });

    expect(
      data.findManyApplicationRegistrations.find(
        (registration) => registration.id === applicationRegistrationId,
      )?.billingOperationAmounts,
    ).toEqual([
      {
        operation: 'enrichLead',
        creditsPerUnitMicro: null,
        status: 'DECLARED',
      },
      {
        operation: 'enrichPerson',
        creditsPerUnitMicro: 50000,
        status: 'RETIRED',
      },
      {
        operation: 'enrichCompany',
        creditsPerUnitMicro: 120000,
        status: 'PENDING',
      },
    ]);
  });

  it('should reject an operation name that ends with a space', async () => {
    const applicationRegistrationId = await uploadVersionWithManifestPrice({
      version: '1.0.0',
    });

    const { errors } = await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingOperationAmounts: [
          { operation: 'enrichCompany ', creditsPerUnitMicro: 50000 },
        ],
      },
      expectToFail: true,
    });

    expect(errors[0].message).toContain('starts or ends with a space');
  });

  it('should keep the operation amount accepted on install when the registration raises it', async () => {
    const applicationRegistrationId = await uploadVersionWithManifestPrice({
      version: '1.0.0',
    });

    await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingOperationAmounts: [
          { operation: 'enrichPerson', creditsPerUnitMicro: 50000 },
        ],
      },
    });
    await installApplication({
      input: { universalIdentifier: UPLOADED_APP_UNIVERSAL_IDENTIFIER },
    });
    await updateApplicationRegistrationBilling({
      input: {
        id: applicationRegistrationId,
        billingOperationAmounts: [
          { operation: 'enrichPerson', creditsPerUnitMicro: 90000 },
        ],
      },
    });
    await uploadVersionWithManifestPrice({ version: '1.1.0' });
    await installApplication({
      input: { universalIdentifier: UPLOADED_APP_UNIVERSAL_IDENTIFIER },
    });

    expect(
      (await findInstalledApplication()).acceptedBillingOperationAmounts,
    ).toEqual({ enrichPerson: { creditsPerUnitMicro: 50000 } });
  });

  it('should copy the manifest prices on the first upload of a registration created without any', async () => {
    const response = await makeMetadataApiRequest({
      query: gql`
        mutation CreateApplicationRegistration(
          $input: CreateApplicationRegistrationInput!
        ) {
          createApplicationRegistration(input: $input) {
            applicationRegistration {
              id
            }
          }
        }
      `,
      variables: {
        input: {
          name: 'Registered before its first upload',
          universalIdentifier: UPLOADED_APP_UNIVERSAL_IDENTIFIER,
        },
      },
    });

    const applicationRegistrationId: string =
      response.body.data.createApplicationRegistration.applicationRegistration
        .id;

    expect(await findStoredBillingPrices(applicationRegistrationId)).toBeNull();

    await uploadVersionWithManifestPrice({ version: '1.0.0' });

    expect(await findStoredBillingPrices(applicationRegistrationId)).toEqual([
      MANIFEST_PRICE,
    ]);
  });
});
