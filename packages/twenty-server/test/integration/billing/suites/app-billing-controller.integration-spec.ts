import { findManyApplications } from 'test/integration/graphql/utils/find-many-applications.util';
import {
  APPLICATION_ONLY_REST_REQUEST_FACTORIES,
  makeApplicationOnlyRestRequest,
} from 'test/integration/metadata/suites/application/utils/application-only-endpoint-request-factories.util';
import { generateAppleAdminApplicationTokenPair } from 'test/integration/utils/generate-apple-admin-application-token-pair.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { CREDIT_UNAVAILABLE_REASONS } from 'twenty-shared/application-runtime';
import { isDefined } from 'twenty-shared/utils';

import { type AppBillingService } from 'src/engine/core-modules/billing/app-billing/app-billing.service';
import { type UsageLimitQuotaService } from 'src/engine/core-modules/usage-limit/services/usage-limit-quota.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

describe('AppBillingController (integration)', () => {
  let applicationId: string;
  let applicationToken: string;
  let userBoundApplicationToken: string;

  beforeAll(async () => {
    const { data } = await findManyApplications({ expectToFail: false });

    const standardApplication = data.findManyApplications.find(
      (application) =>
        application.universalIdentifier ===
        TWENTY_STANDARD_APPLICATION.universalIdentifier,
    );

    if (!isDefined(standardApplication)) {
      throw new Error('The standard application is not installed');
    }

    applicationId = standardApplication.id;

    const tokenPair = await generateApplicationTokenPair({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId,
    });

    applicationToken = tokenPair.applicationAccessToken.token;

    const userBoundTokenPair = await generateAppleAdminApplicationTokenPair({
      applicationId,
    });

    userBoundApplicationToken = userBoundTokenPair.applicationAccessToken.token;
  });

  it('tells the calling application whether credits are available', async () => {
    const response = await makeApplicationOnlyRestRequest(
      APPLICATION_ONLY_REST_REQUEST_FACTORIES['GET /app/billing/credits'](),
      applicationToken,
    );

    expect(response.status).toBe(200);
    expect([
      { hasAvailableCredits: true },
      ...CREDIT_UNAVAILABLE_REASONS.map((reason) => ({
        hasAvailableCredits: false,
        reason,
      })),
    ]).toContainEqual(response.body);
  });

  it('records a charge for the calling application', async () => {
    const emitChargeEventSpy = jest.spyOn(
      getAppProviderByClassName<AppBillingService>('AppBillingService'),
      'emitChargeEvent',
    );

    try {
      const response = await makeApplicationOnlyRestRequest(
        APPLICATION_ONLY_REST_REQUEST_FACTORIES['POST /app/billing/charge'](),
        applicationToken,
      );

      expect(response.status).toBe(204);
      expect(emitChargeEventSpy).toHaveBeenCalledTimes(1);
      expect(emitChargeEventSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          applicationId,
        }),
      );
    } finally {
      emitChargeEventSpy.mockRestore();
    }
  });

  it('refuses a charge made with a user-bound application token', async () => {
    const emitChargeEventSpy = jest.spyOn(
      getAppProviderByClassName<AppBillingService>('AppBillingService'),
      'emitChargeEvent',
    );

    try {
      const response = await makeApplicationOnlyRestRequest(
        APPLICATION_ONLY_REST_REQUEST_FACTORIES['POST /app/billing/charge'](),
        userBoundApplicationToken,
      );

      expect(response.status).toBe(403);
      expect(emitChargeEventSpy).not.toHaveBeenCalled();
    } finally {
      emitChargeEventSpy.mockRestore();
    }
  });

  describe('with an amount accepted for an operation', () => {
    const ACCEPTED_CREDITS_PER_UNIT_MICRO = 20_000;
    let chargeSpy: jest.SpyInstance;

    // Kept as the stored JSON text so that the row is put back exactly as it was
    type ApplicationBillingColumns = {
      billing: string;
      acceptedBillingOperationAmounts: string | null;
    };
    let previousApplicationBilling: ApplicationBillingColumns;

    const setApplicationBilling = async ({
      billing,
      acceptedBillingOperationAmounts,
    }: ApplicationBillingColumns) => {
      await globalThis.testDataSource.query(
        `UPDATE core."application"
         SET billing = $2::jsonb, "acceptedBillingOperationAmounts" = $3::jsonb
         WHERE id = $1`,
        [applicationId, billing, acceptedBillingOperationAmounts],
      );
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
        'flatApplicationMaps',
      ]);
    };

    const chargeOperation = (body: Record<string, unknown>) =>
      makeApplicationOnlyRestRequest(
        { method: 'post', path: '/app/billing/charge', body },
        applicationToken,
      );

    beforeAll(async () => {
      [previousApplicationBilling] = await globalThis.testDataSource.query(
        `SELECT billing::text, "acceptedBillingOperationAmounts"::text
         FROM core."application" WHERE id = $1`,
        [applicationId],
      );

      await setApplicationBilling({
        billing: JSON.stringify({
          operations: {
            recordCall: { operationType: 'CALL_RECORDING', label: 'Call' },
            enrichPerson: { label: 'Person enrichment' },
          },
        }),
        acceptedBillingOperationAmounts: JSON.stringify({
          recordCall: { creditsPerUnitMicro: ACCEPTED_CREDITS_PER_UNIT_MICRO },
        }),
      });
    });

    afterAll(async () => {
      await setApplicationBilling(previousApplicationBilling);
    });

    beforeEach(() => {
      chargeSpy = jest
        .spyOn(
          getAppProviderByClassName<UsageLimitQuotaService>(
            'UsageLimitQuotaService',
          ),
          'charge',
        )
        .mockResolvedValue({ exhaustedKind: null });
    });

    afterEach(() => {
      chargeSpy.mockRestore();
    });

    const expectChargedEvent = (event: Record<string, unknown>) =>
      expect(chargeSpy).toHaveBeenCalledWith({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        events: [expect.objectContaining(event)],
      });

    it('charges the accepted amount per unit when the application sends none', async () => {
      const response = await chargeOperation({
        operation: 'recordCall',
        quantity: 30,
      });

      expect(response.status).toBe(204);
      expectChargedEvent({
        creditsUsedMicro: 30 * ACCEPTED_CREDITS_PER_UNIT_MICRO,
        quantity: 30,
      });
    });

    it('charges nothing for a recording its free minutes fully cover', async () => {
      const response = await chargeOperation({
        operation: 'recordCall',
        creditsUsedMicro: 0,
        quantity: 30,
      });

      expect(response.status).toBe(204);
      expectChargedEvent({ creditsUsedMicro: 0, quantity: 30 });
    });

    it('charges only the minutes beyond the free ones of a partly free recording', async () => {
      const response = await chargeOperation({
        operation: 'recordCall',
        creditsUsedMicro: 333_333,
        quantity: 30,
      });

      expect(response.status).toBe(204);
      expectChargedEvent({ creditsUsedMicro: 333_333, quantity: 30 });
    });

    it('refuses a null amount, as a NaN is serialized, when an amount is accepted', async () => {
      const response = await chargeOperation({
        operation: 'recordCall',
        creditsUsedMicro: null,
        quantity: 30,
      });

      expect(response.status).toBe(400);
      expect(chargeSpy).not.toHaveBeenCalled();
    });

    it('refuses a charge without an amount for an operation that has none accepted', async () => {
      const response = await chargeOperation({
        operation: 'enrichPerson',
        quantity: 1,
      });

      expect(response.status).toBe(400);
      expect(chargeSpy).not.toHaveBeenCalled();
    });
  });
});
