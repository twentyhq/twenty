import {
  readAllowanceConsumedMicro,
  refreshCurrentBillingSubscription,
  setupResourceCreditSubscription,
} from 'test/integration/billing/utils/billing-credit-fixtures.util';
import { makeApplicationOnlyRestRequest } from 'test/integration/metadata/suites/application/utils/application-only-endpoint-request-factories.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { randomUUID } from 'node:crypto';

import {
  type ClickHouseClient,
  ClickHouseLogLevel,
  createClient as createClickHouseClient,
} from '@clickhouse/client';
import { addMonths, startOfMonth } from 'date-fns';
import { gql } from 'graphql-tag';
import { createClient as createRedisClient } from 'redis';
import {
  type ApplicationFreeUsage,
  type Manifest,
  TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS,
  type UsageOperationTypeValue,
} from 'twenty-shared/application';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { UserCreditsFallback } from 'src/engine/core-modules/billing/enums/billing-user-credits-fallback.enum';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';

const APPLICATION_UNIVERSAL_IDENTIFIER =
  TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.CALL_RECORDER;
const ROLE_UNIVERSAL_IDENTIFIER = randomUUID();
const FREE_CREDITS_MICRO = 1_000;
const UNREACHABLE_ALLOWANCE_MICRO = 1_000_000_000_000;
const CLICKHOUSE_FLUSH_TIMEOUT_MS = 30_000;
const EXECUTION_TIMEOUT_MS = 120_000;

const FREE_USAGE: ApplicationFreeUsage[] = [
  {
    key: 'calls',
    label: 'Free call recording',
    creditsMicro: FREE_CREDITS_MICRO,
    per: 'user',
    period: 'billingPeriod',
    operationTypes: ['CALL_RECORDING'],
  },
  {
    key: 'operations',
    label: 'Free operations',
    creditsMicro: FREE_CREDITS_MICRO,
    per: 'workspace',
    period: 'billingPeriod',
    operationTypes: ['APP_OPERATION'],
  },
];

const UPDATE_USER_CREDITS_FALLBACK = gql`
  mutation UpdateUserCreditsFallback(
    $userCreditsFallback: UserCreditsFallback!
  ) {
    updateUserCreditsFallback(userCreditsFallback: $userCreditsFallback) {
      id
    }
  }
`;

const isBillingEnabled = process.env.IS_BILLING_ENABLED === 'true';

const buildManifest = (): Manifest => {
  const baseManifest = buildBaseManifest({
    appId: APPLICATION_UNIVERSAL_IDENTIFIER,
    roleId: ROLE_UNIVERSAL_IDENTIFIER,
  });

  return {
    ...baseManifest,
    application: {
      ...baseManifest.application,
      billing: { freeUsage: FREE_USAGE },
    },
  };
};

type ChargeRow = {
  userWorkspaceId: string;
  creditsUsedMicro: number;
  userCreditsUsedMicro: number;
};

(isBillingEnabled ? describe : describe.skip)('App free usage', () => {
  let clickHouseClient: ClickHouseClient;
  let redis: Awaited<ReturnType<typeof createRedisClient>>;
  let applicationId: string;
  let applicationToken: string;

  const charge = async (body: {
    creditsUsedMicro: number;
    operationType: UsageOperationTypeValue;
    userWorkspaceId?: string;
  }) => {
    const response = await makeApplicationOnlyRestRequest(
      {
        method: 'post',
        path: '/app/billing/charge',
        body: { quantity: 1, ...body },
      },
      applicationToken,
    );

    expect(response.status).toBe(204);
  };

  const findChargeRows = async (
    operationType: UsageOperationTypeValue,
  ): Promise<ChargeRow[]> => {
    const result = await clickHouseClient.query({
      query: `SELECT userWorkspaceId, creditsUsedMicro, userCreditsUsedMicro
              FROM usageEvent
              WHERE workspaceId = {workspaceId:String}
                AND applicationId = {applicationId:String}
                AND operationType = {operationType:String}
              ORDER BY userWorkspaceId, creditsUsedMicro`,
      query_params: {
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId,
        operationType,
      },
      format: 'JSONEachRow',
    });

    const rows = await result.json<Record<keyof ChargeRow, string>>();

    return rows.map((row) => ({
      userWorkspaceId: row.userWorkspaceId,
      creditsUsedMicro: Number(row.creditsUsedMicro),
      userCreditsUsedMicro: Number(row.userCreditsUsedMicro),
    }));
  };

  const waitForChargeRows = (
    operationType: UsageOperationTypeValue,
    expectedRows: ChargeRow[],
  ) =>
    expectEventually(
      async () => {
        expect(await findChargeRows(operationType)).toEqual(expectedRows);
      },
      { timeoutMs: CLICKHOUSE_FLUSH_TIMEOUT_MS, intervalMs: 250 },
    );

  const deleteChargeRows = () =>
    clickHouseClient.command({
      query: `ALTER TABLE usageEvent DELETE WHERE workspaceId = {workspaceId:String} AND applicationId = {applicationId:String}`,
      query_params: { workspaceId: SEED_APPLE_WORKSPACE_ID, applicationId },
      clickhouse_settings: { mutations_sync: '2' },
    });

  const updateUserCreditsFallback = async (
    userCreditsFallback: UserCreditsFallback,
  ) => {
    const response = await makeMetadataApiRequest({
      query: UPDATE_USER_CREDITS_FALLBACK,
      variables: { userCreditsFallback },
    });

    expect(response.body.errors).toBeUndefined();
  };

  beforeAll(async () => {
    clickHouseClient = createClickHouseClient({
      url: process.env.CLICKHOUSE_URL,
      clickhouse_settings: { allow_experimental_json_type: 1 },
      log: { level: ClickHouseLogLevel.OFF },
    });
    redis = await createRedisClient({ url: process.env.REDIS_URL }).connect();

    await setupApplicationForSync({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      name: 'Call Recorder',
      description: 'Records calls',
      sourcePath: 'call-recorder',
    });
    jest.useRealTimers();

    await syncApplication({ manifest: buildManifest(), expectToFail: false });

    const [application] = await global.testDataSource.query(
      `SELECT id, billing FROM core."application"
       WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [APPLICATION_UNIVERSAL_IDENTIFIER, SEED_APPLE_WORKSPACE_ID],
    );

    expect(application.billing).toEqual({ freeUsage: FREE_USAGE });

    applicationId = application.id;

    const { applicationAccessToken } = await generateApplicationTokenPair({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId,
    });

    applicationToken = applicationAccessToken.token;

    const periodStart = startOfMonth(new Date());

    await setupResourceCreditSubscription({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      periodStart,
      periodEnd: addMonths(periodStart, 1),
      creditAmountMicro: UNREACHABLE_ALLOWANCE_MICRO,
    });
    await refreshCurrentBillingSubscription(SEED_APPLE_WORKSPACE_ID);
  }, EXECUTION_TIMEOUT_MS);

  afterAll(async () => {
    await deleteChargeRows();

    const freeUsageCounterKeys = await redis.keys(
      `*{${SEED_APPLE_WORKSPACE_ID}}:quota-consumed:*:application:${applicationId}:*`,
    );

    if (isNonEmptyArray(freeUsageCounterKeys)) {
      await redis.del(freeUsageCounterKeys);
    }

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });

    await redis.quit();
    await clickHouseClient.close();
  }, EXECUTION_TIMEOUT_MS);

  it(
    "pays a user's charges from their free credits, then spills the rest to workspace credits",
    async () => {
      const allowanceConsumed = await readAllowanceConsumedMicro(
        SEED_APPLE_WORKSPACE_ID,
      );

      await charge({
        creditsUsedMicro: 600,
        operationType: 'CALL_RECORDING',
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      });
      await charge({
        creditsUsedMicro: 700,
        operationType: 'CALL_RECORDING',
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      });
      await charge({
        creditsUsedMicro: 200,
        operationType: 'CALL_RECORDING',
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
      });
      await charge({ creditsUsedMicro: 500, operationType: 'CALL_RECORDING' });

      expect(await readAllowanceConsumedMicro(SEED_APPLE_WORKSPACE_ID)).toBe(
        allowanceConsumed + 300 + 500,
      );

      await waitForChargeRows('CALL_RECORDING', [
        { userWorkspaceId: '', creditsUsedMicro: 500, userCreditsUsedMicro: 0 },
        {
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
          creditsUsedMicro: 600,
          userCreditsUsedMicro: 600,
        },
        {
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
          creditsUsedMicro: 700,
          userCreditsUsedMicro: 400,
        },
        {
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
          creditsUsedMicro: 200,
          userCreditsUsedMicro: 200,
        },
      ]);
    },
    EXECUTION_TIMEOUT_MS,
  );

  it(
    'shares the workspace free credits between users and spills past them even in STOP mode',
    async () => {
      await updateUserCreditsFallback(UserCreditsFallback.STOP);

      try {
        const allowanceConsumed = await readAllowanceConsumedMicro(
          SEED_APPLE_WORKSPACE_ID,
        );

        await charge({
          creditsUsedMicro: 600,
          operationType: 'APP_OPERATION',
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
        });
        await charge({
          creditsUsedMicro: 700,
          operationType: 'APP_OPERATION',
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
        });

        expect(await readAllowanceConsumedMicro(SEED_APPLE_WORKSPACE_ID)).toBe(
          allowanceConsumed + 300,
        );
      } finally {
        await updateUserCreditsFallback(UserCreditsFallback.WORKSPACE_CREDITS);
      }

      await waitForChargeRows('APP_OPERATION', [
        {
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
          creditsUsedMicro: 600,
          userCreditsUsedMicro: 600,
        },
        {
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
          creditsUsedMicro: 700,
          userCreditsUsedMicro: 400,
        },
      ]);
    },
    EXECUTION_TIMEOUT_MS,
  );
});
