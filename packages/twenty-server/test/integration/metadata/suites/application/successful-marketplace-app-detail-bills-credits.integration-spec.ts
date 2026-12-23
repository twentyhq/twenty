import gql from 'graphql-tag';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { uploadAppTarball } from 'test/integration/metadata/suites/application/utils/upload-app-tarball.util';
import { updateApplicationRegistrationBilling } from 'test/integration/metadata/suites/application-registration/utils/update-application-registration-billing.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { type ApplicationBilling } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

jest.setTimeout(120000);

const FIND_MARKETPLACE_APP_DETAIL = gql`
  query FindMarketplaceAppDetail($universalIdentifier: String!) {
    findMarketplaceAppDetail(universalIdentifier: $universalIdentifier) {
      billsCredits
      billingOperationAmounts {
        operation
        label
        creditsPerUnitMicro
      }
    }
  }
`;

const setRegistrationPricingEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_APPLICATION_REGISTRATION_PRICING_ENABLED,
    value,
    expectToFail: false,
  });

describe('Marketplace app detail billsCredits', () => {
  const uploadedUniversalIdentifiers: string[] = [];

  const uploadApp = async (billing?: ApplicationBilling) => {
    const universalIdentifier = uuidv4();
    const baseManifest = buildBaseManifest({
      appId: universalIdentifier,
      roleId: uuidv4(),
    });

    const tarball = await createAppTarball({
      'manifest.json': JSON.stringify({
        ...baseManifest,
        application: { ...baseManifest.application, billing },
      }),
      'package.json': JSON.stringify({
        name: `test-bills-credits-${universalIdentifier}`,
        version: '1.0.0',
      }),
    });

    const { data } = await uploadAppTarball({
      tarballBuffer: tarball,
      universalIdentifier,
    });

    uploadedUniversalIdentifiers.push(universalIdentifier);

    return {
      universalIdentifier,
      applicationRegistrationId: data.uploadAppTarball.id,
    };
  };

  const findMarketplaceAppDetail = async (universalIdentifier: string) => {
    const response = await makeMetadataApiRequest({
      query: FIND_MARKETPLACE_APP_DETAIL,
      variables: { universalIdentifier },
    });

    expect(response.body.errors).toBeUndefined();

    return response.body.data.findMarketplaceAppDetail;
  };

  const findBillsCredits = async (universalIdentifier: string) =>
    (await findMarketplaceAppDetail(universalIdentifier)).billsCredits;

  beforeAll(() => {
    jest.useRealTimers();
  });

  afterAll(async () => {
    for (const universalIdentifier of uploadedUniversalIdentifiers) {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier: universalIdentifier,
      });
    }

    jest.useFakeTimers();
  });

  it('asks consent to bill credits for an app declaring billable operations', async () => {
    const { universalIdentifier } = await uploadApp({
      description: '$0.02 per minute recorded',
      operations: {
        recordMeeting: {
          operationType: 'CALL_RECORDING',
          label: 'Meeting recording',
        },
      },
    });

    expect(await findBillsCredits(universalIdentifier)).toBe(true);
  });

  it('does not ask consent to bill credits for an app declaring no billing', async () => {
    const { universalIdentifier } = await uploadApp();

    expect(await findBillsCredits(universalIdentifier)).toBe(false);
  });

  describe('with an amount set for an operation', () => {
    const uploadAppWithPersonEnrichmentAmount = async () => {
      const { universalIdentifier, applicationRegistrationId } =
        await uploadApp({
          operations: {
            enrichPerson: { label: 'Person enrichment' },
            recordMeeting: { label: 'Meeting recording' },
          },
        });

      await updateApplicationRegistrationBilling({
        input: {
          id: applicationRegistrationId,
          billingOperationAmounts: [
            { operation: 'enrichPerson', creditsPerUnitMicro: 50000 },
          ],
        },
      });

      return universalIdentifier;
    };

    beforeEach(async () => {
      await setRegistrationPricingEnabled(true);
    });

    afterEach(async () => {
      await setRegistrationPricingEnabled(false);
    });

    it('lists the declared operations with the amount set for them', async () => {
      const universalIdentifier = await uploadAppWithPersonEnrichmentAmount();

      expect(
        (await findMarketplaceAppDetail(universalIdentifier))
          .billingOperationAmounts,
      ).toEqual([
        {
          operation: 'enrichPerson',
          label: 'Person enrichment',
          creditsPerUnitMicro: 50000,
        },
        {
          operation: 'recordMeeting',
          label: 'Meeting recording',
          creditsPerUnitMicro: null,
        },
      ]);
    });

    it('lists no amount once registration pricing is turned off', async () => {
      const universalIdentifier = await uploadAppWithPersonEnrichmentAmount();

      await setRegistrationPricingEnabled(false);

      expect(
        (await findMarketplaceAppDetail(universalIdentifier))
          .billingOperationAmounts,
      ).toEqual([
        {
          operation: 'enrichPerson',
          label: 'Person enrichment',
          creditsPerUnitMicro: null,
        },
        {
          operation: 'recordMeeting',
          label: 'Meeting recording',
          creditsPerUnitMicro: null,
        },
      ]);
    });
  });
});
