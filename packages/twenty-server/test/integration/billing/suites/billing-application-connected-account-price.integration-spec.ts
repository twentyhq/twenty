import { randomUUID } from 'node:crypto';

import Stripe from 'stripe';
import { type ObjectLiteral, Repository } from 'typeorm';

import { billingApplicationInclusionsOperationFactory } from 'test/integration/billing/utils/billing-application-inclusions-operation-factory.util';
import { connectedAccountOwnersOperationFactory } from 'test/integration/billing/utils/connected-account-owners-operation-factory.util';
import {
  getSeededBillingWorkspaceId,
  setupResourceCreditSubscription,
  TEST_STRIPE_SUBSCRIPTION_ID,
} from 'test/integration/billing/utils/billing-credit-fixtures.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { findConnectionProvidersByApplication } from 'test/integration/metadata/suites/connection-provider/utils/find-connection-providers-by-application.util';
import { createRoleWithPermissionFlags } from 'test/integration/metadata/suites/role/utils/create-role-with-permission-flags.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import {
  deleteConnectedAccount,
  disconnectConnectedAccount,
} from 'test/integration/utils/query-messaging.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { PermissionFlagType } from 'twenty-shared/constants';
import { ConnectedAccountProvider } from 'twenty-shared/types';

import { BackfillPlanApplicationBillingOfBillingSubscriptionsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-slow-1798118300001-backfill-plan-application-billing-of-billing-subscriptions';
import { type ConnectedAccountBillingNotificationService } from 'src/engine/core-modules/application/connected-account-billing-notification/connected-account-billing-notification.service';
import { ConnectionProviderExceptionCode } from 'src/engine/core-modules/application/connection-provider/connection-provider-exception-code.enum';
import { type ConnectionProviderConnectedAccountService } from 'src/engine/core-modules/application/connection-provider/connection-provider-connected-account.service';
import { type AppOAuthRevokeService } from 'src/engine/core-modules/application/connection-provider/refresh/services/app-oauth-revoke.service';
import { SyncSubscriptionApplicationsJob } from 'src/engine/core-modules/billing/jobs/sync-subscription-applications.job';
import { type BillingSeatService } from 'src/engine/core-modules/billing/services/billing-seat.service';
import { type BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { type BillingSubscriptionUpdateService } from 'src/engine/core-modules/billing/services/billing-subscription-update.service';
import { type StripeSubscriptionScheduleService } from 'src/engine/core-modules/billing/stripe/services/stripe-subscription-schedule.service';
import { type StripeSubscriptionService } from 'src/engine/core-modules/billing/stripe/services/stripe-subscription.service';
import { type SubscriptionWithSchedule } from 'src/engine/core-modules/billing/types/billing-subscription-with-schedule.type';
import { buildApplicationStripeProductId } from 'src/engine/core-modules/billing/utils/build-application-stripe-product-id.util';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { PermissionsExceptionMessage } from 'src/engine/permissions/permissions.exception';
import { type AgentInboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-inbox.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

type StripeItem = { id: string; price: { id: string }; quantity: number };

const PRICE: ApplicationBillingPrice = {
  universalIdentifier: '6f0d2c1e-8a47-4b93-9e15-3c7d5a2b4f80',
  label: 'Per connected account',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 1000,
  per: 'CONNECTED_ACCOUNT',
};

const FULLY_INCLUDED_PRICE: ApplicationBillingPrice = {
  ...PRICE,
  universalIdentifier: '2b8e5d41-7c0f-4a69-b3d2-9f61e8c7a054',
  label: 'Fully included',
  amountCents: 300,
};

const BASE_PRODUCT_ID = 'prod_base_connected_account_price_test';
const BASE_MONTH_PRICE_ID = 'price_base_connected_account_price_test';
const BASE_SUBSCRIPTION_ITEM_ID = 'si_base_connected_account_price_test';
const CREDIT_SUBSCRIPTION_ITEM_ID = 'si_resource_credit_test';
const CREDIT_PRICE_ID = 'price_resource_credit_test';

const assignRoleToJony = async (roleId: string) =>
  updateWorkspaceMemberRole({
    expectToFail: false,
    input: { workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY, roleId },
  });

const query = async <TRow>(
  sql: string,
  params: unknown[] = [],
): Promise<TRow[]> => globalThis.testDataSource.query(sql, params);

const insertMonthAndYearPrices = async ({
  stripeProductId,
  monthPriceId,
  monthAmountCents,
}: {
  stripeProductId: string;
  monthPriceId: string;
  monthAmountCents: number;
}) =>
  query(
    `INSERT INTO core."billingPrice"
       ("stripePriceId", "stripeProductId", active, currency, "taxBehavior",
        type, "billingScheme", "usageType", interval, "unitAmount", metadata)
     VALUES ($1, $3, true, 'usd', 'UNSPECIFIED', 'RECURRING', 'PER_UNIT', 'LICENSED', 'month', $4, '{}'),
            ($2, $3, true, 'usd', 'UNSPECIFIED', 'RECURRING', 'PER_UNIT', 'LICENSED', 'year', $5, '{}')`,
    [
      monthPriceId,
      `${monthPriceId}_year`,
      stripeProductId,
      monthAmountCents,
      monthAmountCents * 12,
    ],
  );

describe('Application price per connected account (integration)', () => {
  let workspaceId: string;
  let applicationUniversalIdentifier: string;
  let applicationStripeProductId: string;
  let fullyIncludedStripeProductId: string;
  let applicationMonthPriceId: string;
  let stripeItems: StripeItem[];
  let updateSubscriptionSpy: jest.SpyInstance;
  let billingQueueAddSpy: jest.SpyInstance;
  let spies: jest.SpyInstance[];

  const findApplicationItem = () =>
    stripeItems.find(({ price }) => price.id === applicationMonthPriceId);

  const runApplicationsSync = async () => {
    expect(billingQueueAddSpy).toHaveBeenCalledWith(
      SyncSubscriptionApplicationsJob.name,
      { workspaceId },
      expect.not.objectContaining({ delay: expect.anything() }),
    );
    billingQueueAddSpy.mockClear();

    await getAppProviderByClassName<BillingSubscriptionUpdateService>(
      'BillingSubscriptionUpdateService',
    ).syncApplications({ workspaceId });
  };

  const findUserWorkspace = async () => {
    const [userWorkspace] = await query<{ id: string; userId: string }>(
      `SELECT id, "userId" FROM core."userWorkspace" WHERE "workspaceId" = $1 LIMIT 1`,
      [workspaceId],
    );

    return userWorkspace;
  };

  const includeOneAccountPerMember = async () => {
    await query(
      `UPDATE core."billingProduct" SET metadata = metadata || $2::jsonb WHERE "stripeProductId" = $1`,
      [
        BASE_PRODUCT_ID,
        JSON.stringify({
          [`app:${applicationUniversalIdentifier}`]: JSON.stringify({
            prices: {
              [PRICE.universalIdentifier]: { includedPerWorkspaceMember: 1 },
            },
          }),
        }),
      ],
    );
  };

  const connectAccount = async ({
    handle,
    reconnectingConnectedAccountId = null,
    userWorkspaceId,
  }: {
    handle: string;
    reconnectingConnectedAccountId?: string | null;
    userWorkspaceId?: string;
  }): Promise<string> => {
    const [provider] = await findConnectionProvidersByApplication(
      applicationUniversalIdentifier,
    );
    const userWorkspace = await findUserWorkspace();

    const connectedAccount =
      await getAppProviderByClassName<ConnectionProviderConnectedAccountService>(
        'ConnectionProviderConnectedAccountService',
      ).persist({
        provider,
        credentials: undefined,
        handle,
        identifiedAccount: null,
        workspaceId,
        userId: userWorkspace.userId,
        userWorkspaceId: userWorkspaceId ?? userWorkspace.id,
        scope: 'WORKSPACE',
        reconnectingConnectedAccountId,
      });

    await waitForAllJobsToFinish();

    return connectedAccount.id;
  };

  const insertConnectedAccount = async ({
    applicationId,
    archivedAt = null,
    provider = ConnectedAccountProvider.APP,
    userWorkspaceId,
    scope = 'WORKSPACE',
  }: {
    applicationId: string | null;
    archivedAt?: Date | null;
    provider?: ConnectedAccountProvider;
    userWorkspaceId?: string;
    scope?: 'USER' | 'WORKSPACE';
  }): Promise<string> => {
    const id = randomUUID();

    await query(
      `INSERT INTO core."connectedAccount"
         (id, handle, provider, scope, "workspaceId", "userWorkspaceId", "applicationId", "archivedAt")
       VALUES ($1, $2, $3, $8, $4, $5, $6, $7)`,
      [
        id,
        `not-billed-${randomUUID()}@apple.dev`,
        provider,
        workspaceId,
        userWorkspaceId ?? (await findUserWorkspace()).id,
        applicationId,
        archivedAt,
        scope,
      ],
    );

    return id;
  };

  beforeEach(async () => {
    const billingSubscriptionService =
      getAppProviderByClassName<BillingSubscriptionService>(
        'BillingSubscriptionService',
      );

    spies = [];

    workspaceId = await getSeededBillingWorkspaceId();
    applicationUniversalIdentifier = randomUUID();
    applicationStripeProductId = buildApplicationStripeProductId({
      applicationUniversalIdentifier,
      price: PRICE,
    });
    fullyIncludedStripeProductId = buildApplicationStripeProductId({
      applicationUniversalIdentifier,
      price: FULLY_INCLUDED_PRICE,
    });
    applicationMonthPriceId = `price_${applicationStripeProductId}`;

    await setupApplicationForSync({
      applicationUniversalIdentifier,
      name: 'Test Application',
      description: 'App billed per connected account',
      sourcePath: 'test-connected-account-price',
    });

    jest.useRealTimers();

    const baseManifest = buildBaseManifest({
      appId: applicationUniversalIdentifier,
      roleId: randomUUID(),
    });

    await syncApplication({
      manifest: {
        ...baseManifest,
        connectionProviders: [
          {
            universalIdentifier: randomUUID(),
            name: 'fathom',
            displayName: 'Fathom',
            type: 'oauth',
            oauth: {
              authorizationEndpoint: 'https://fathom.video/oauth2/authorize',
              tokenEndpoint: 'https://api.fathom.ai/oauth2/token',
              scopes: ['public_api'],
              clientIdVariable: 'FATHOM_CLIENT_ID',
              clientSecretVariable: 'FATHOM_CLIENT_SECRET',
            },
          },
        ],
      },
      expectToFail: false,
    });

    await query(
      `UPDATE core."application"
       SET "sourceType" = 'npm', version = '1.0.0', "acceptedBillingPrices" = $3::jsonb
       WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [applicationUniversalIdentifier, workspaceId, JSON.stringify([PRICE])],
    );
    const { subscriptionId: billingSubscriptionId } =
      await setupResourceCreditSubscription({
        workspaceId,
        periodStart: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        periodEnd: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        creditAmountMicro: 1_000_000,
      });

    await query(
      `INSERT INTO core."billingProduct" ("stripeProductId", active, name, description, metadata)
       VALUES ($1, true, 'Pro', '', $2),
              ($3, true, 'Test Application - Per connected account', '', $4)`,
      [
        BASE_PRODUCT_ID,
        JSON.stringify({
          productKey: 'BASE_PRODUCT',
          planKey: 'PRO',
          priceUsageBased: 'LICENSED',
        }),
        applicationStripeProductId,
        JSON.stringify({
          productKey: 'APPLICATION',
          priceUsageBased: 'LICENSED',
        }),
      ],
    );
    await insertMonthAndYearPrices({
      stripeProductId: BASE_PRODUCT_ID,
      monthPriceId: BASE_MONTH_PRICE_ID,
      monthAmountCents: 900,
    });
    await insertMonthAndYearPrices({
      stripeProductId: applicationStripeProductId,
      monthPriceId: applicationMonthPriceId,
      monthAmountCents: PRICE.amountCents,
    });
    await query(
      `INSERT INTO core."billingSubscriptionItem"
         ("billingSubscriptionId", "stripeSubscriptionId", "stripeProductId",
          "stripePriceId", "stripeSubscriptionItemId", quantity, metadata)
       VALUES ($1, $2, $3, $4, $5, 1, '{}')`,
      [
        billingSubscriptionId,
        TEST_STRIPE_SUBSCRIPTION_ID,
        BASE_PRODUCT_ID,
        BASE_MONTH_PRICE_ID,
        BASE_SUBSCRIPTION_ITEM_ID,
      ],
    );

    const billedSeats =
      (await getAppProviderByClassName<BillingSeatService>(
        'BillingSeatService',
      ).computeCurrentBilledSeats(workspaceId)) ?? 0;

    stripeItems = [
      {
        id: BASE_SUBSCRIPTION_ITEM_ID,
        price: { id: BASE_MONTH_PRICE_ID },
        quantity: billedSeats,
      },
      {
        id: CREDIT_SUBSCRIPTION_ITEM_ID,
        price: { id: CREDIT_PRICE_ID },
        quantity: 1,
      },
    ];

    const buildStripeSubscription = () =>
      ({
        id: TEST_STRIPE_SUBSCRIPTION_ID,
        items: { data: stripeItems },
      }) as unknown as SubscriptionWithSchedule;

    updateSubscriptionSpy = jest
      .spyOn(
        getAppProviderByClassName<StripeSubscriptionService>(
          'StripeSubscriptionService',
        ),
        'updateSubscription',
      )
      .mockImplementation(async (_stripeSubscriptionId, { items = [] }) => {
        for (const item of items) {
          if (item.deleted) {
            stripeItems = stripeItems.filter(({ id }) => id !== item.id);
            continue;
          }

          const existingItem = stripeItems.find(({ id }) => id === item.id);

          if (existingItem) {
            existingItem.price = { id: item.price ?? existingItem.price.id };
            existingItem.quantity = item.quantity ?? existingItem.quantity;
            continue;
          }

          stripeItems.push({
            id: `si_${randomUUID()}`,
            price: { id: item.price ?? '' },
            quantity: item.quantity ?? 1,
          });
        }

        return buildStripeSubscription();
      });

    billingQueueAddSpy = jest
      .spyOn(
        global.app.get<MessageQueueService>(
          getQueueToken(MessageQueue.billingQueue),
        ),
        'add',
      )
      .mockResolvedValue(undefined);

    spies = [
      updateSubscriptionSpy,
      billingQueueAddSpy,
      jest
        .spyOn(
          getAppProviderByClassName<StripeSubscriptionScheduleService>(
            'StripeSubscriptionScheduleService',
          ),
          'loadSubscriptionSchedule',
        )
        .mockImplementation(async () => ({
          subscription: buildStripeSubscription(),
        })),
      jest
        .spyOn(billingSubscriptionService, 'syncSubscriptionToDatabase')
        .mockImplementation(async ({ workspaceId }) =>
          billingSubscriptionService.getCurrentBillingSubscriptionOrThrow({
            workspaceId,
          }),
        ),
      jest
        .spyOn(
          getAppProviderByClassName<AppOAuthRevokeService>(
            'AppOAuthRevokeService',
          ),
          'revokeIfApp',
        )
        .mockResolvedValue(undefined),
    ];
  }, 120000);

  afterEach(async () => {
    await waitForAllJobsToFinish();
    spies.forEach((spy) => spy.mockRestore());

    await query(
      `UPDATE core."billingSubscription" SET "planApplicationBilling" = NULL WHERE "stripeSubscriptionId" = $1`,
      [TEST_STRIPE_SUBSCRIPTION_ID],
    );
    await query(
      `DELETE FROM core."connectedAccount" WHERE "workspaceId" = $1 AND handle LIKE '%@apple.dev' AND provider = $2`,
      [workspaceId, ConnectedAccountProvider.APP],
    );
    await query(
      `DELETE FROM core."billingSubscriptionItem" WHERE "stripeSubscriptionItemId" = $1 OR "stripeProductId" = $2`,
      [BASE_SUBSCRIPTION_ITEM_ID, applicationStripeProductId],
    );
    await query(
      `DELETE FROM core."billingPrice" WHERE "stripeProductId" = ANY($1)`,
      [
        [
          BASE_PRODUCT_ID,
          applicationStripeProductId,
          fullyIncludedStripeProductId,
        ],
      ],
    );
    await query(
      `DELETE FROM core."billingProduct" WHERE "stripeProductId" = ANY($1)`,
      [
        [
          BASE_PRODUCT_ID,
          applicationStripeProductId,
          fullyIncludedStripeProductId,
        ],
      ],
    );
    await query(
      `UPDATE core."application" SET "sourceType" = 'local'
       WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [applicationUniversalIdentifier, workspaceId],
    );
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier,
    });
  }, 120000);

  it('does not create a connected account whose charge is declined', async () => {
    const handle = 'declined-linkedin@apple.dev';

    updateSubscriptionSpy.mockRejectedValueOnce(
      new Stripe.errors.StripeCardError({
        type: 'card_error',
        message: 'Your card was declined.',
      }),
    );

    await expect(connectAccount({ handle })).rejects.toMatchObject({
      code: ConnectionProviderExceptionCode.APPLICATION_CHARGE_DECLINED,
    });

    const connectedAccounts = await query(
      `SELECT id FROM core."connectedAccount" WHERE handle = $1 AND "workspaceId" = $2`,
      [handle, workspaceId],
    );

    expect(connectedAccounts).toHaveLength(0);
    expect(findApplicationItem()).toBeUndefined();
  }, 120000);

  it('charges each of two accounts connected at the same time', async () => {
    const originalSave = Repository.prototype.save;
    let shouldDelayConnectedAccountSave = true;

    spies.push(
      jest
        .spyOn(Repository.prototype, 'save')
        .mockImplementation(async function (
          this: Repository<ObjectLiteral>,
          ...args: unknown[]
        ) {
          if (
            shouldDelayConnectedAccountSave &&
            this.metadata.tableName === 'connectedAccount'
          ) {
            shouldDelayConnectedAccountSave = false;
            await new Promise((resolve) => setTimeout(resolve, 1000));
          }

          return Reflect.apply(originalSave, this, args);
        }),
    );

    await Promise.all([
      connectAccount({ handle: 'first-concurrent-linkedin@apple.dev' }),
      connectAccount({ handle: 'second-concurrent-linkedin@apple.dev' }),
    ]);

    expect(findApplicationItem()?.quantity).toBe(2);
  }, 120000);

  it('does not reconnect a disconnected account whose charge is declined', async () => {
    const handle = 'returning-linkedin@apple.dev';
    const connectedAccountId = await connectAccount({ handle });

    await runApplicationsSync();
    await disconnectConnectedAccount(connectedAccountId);
    await waitForAllJobsToFinish();
    await runApplicationsSync();

    expect(findApplicationItem()).toBeUndefined();

    updateSubscriptionSpy.mockRejectedValueOnce(
      new Stripe.errors.StripeCardError({
        type: 'card_error',
        message: 'Your card was declined.',
      }),
    );

    await expect(
      connectAccount({
        handle,
        reconnectingConnectedAccountId: connectedAccountId,
      }),
    ).rejects.toMatchObject({
      code: ConnectionProviderExceptionCode.APPLICATION_CHARGE_DECLINED,
    });

    const [connectedAccount] = await query<{ archivedAt: Date | null }>(
      `SELECT "archivedAt" FROM core."connectedAccount" WHERE id = $1`,
      [connectedAccountId],
    );

    expect(connectedAccount.archivedAt).not.toBeNull();
    expect(findApplicationItem()).toBeUndefined();
  }, 120000);

  it('bills each connected account of the application and stops with the last one', async () => {
    const firstConnectedAccountId = await connectAccount({
      handle: 'first-linkedin@apple.dev',
    });
    await runApplicationsSync();

    expect(findApplicationItem()?.quantity).toBe(1);

    const secondConnectedAccountId = await connectAccount({
      handle: 'second-linkedin@apple.dev',
    });
    await runApplicationsSync();

    expect(findApplicationItem()?.quantity).toBe(2);

    const updateCallCount = updateSubscriptionSpy.mock.calls.length;

    await connectAccount({
      handle: 'first-linkedin@apple.dev',
      reconnectingConnectedAccountId: firstConnectedAccountId,
    });
    await runApplicationsSync();

    expect(findApplicationItem()?.quantity).toBe(2);
    expect(updateSubscriptionSpy).toHaveBeenCalledTimes(updateCallCount);

    const [application] = await query<{ id: string }>(
      `SELECT id FROM core."application" WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [applicationUniversalIdentifier, workspaceId],
    );
    const [otherApplication] = await query<{ id: string }>(
      `SELECT id FROM core."application" WHERE "workspaceId" = $1 AND id <> $2 LIMIT 1`,
      [workspaceId, application.id],
    );

    await insertConnectedAccount({
      applicationId: application.id,
      archivedAt: new Date(),
    });
    await insertConnectedAccount({ applicationId: otherApplication.id });

    await getAppProviderByClassName<BillingSubscriptionUpdateService>(
      'BillingSubscriptionUpdateService',
    ).syncApplications({ workspaceId });

    expect(findApplicationItem()?.quantity).toBe(2);

    await disconnectConnectedAccount(firstConnectedAccountId);
    await waitForAllJobsToFinish();
    await runApplicationsSync();

    expect(findApplicationItem()?.quantity).toBe(1);

    const nativeConnectedAccountId = await insertConnectedAccount({
      applicationId: null,
      provider: ConnectedAccountProvider.GOOGLE,
    });

    await deleteConnectedAccount(nativeConnectedAccountId);
    await waitForAllJobsToFinish();

    expect(billingQueueAddSpy).not.toHaveBeenCalled();

    await deleteConnectedAccount(secondConnectedAccountId);
    await waitForAllJobsToFinish();
    await runApplicationsSync();

    expect(findApplicationItem()).toBeUndefined();
    expect(updateSubscriptionSpy).toHaveBeenLastCalledWith(
      TEST_STRIPE_SUBSCRIPTION_ID,
      expect.objectContaining({
        items: expect.arrayContaining([
          expect.objectContaining({ deleted: true }),
        ]),
      }),
    );
  }, 120000);

  it('bills the accounts a member connects above their own inclusion', async () => {
    await includeOneAccountPerMember();

    await connectAccount({ handle: 'included-linkedin@apple.dev' });

    expect(findApplicationItem()).toBeUndefined();

    await connectAccount({ handle: 'billed-linkedin@apple.dev' });

    expect(findApplicationItem()?.quantity).toBe(1);

    await runApplicationsSync();

    expect(findApplicationItem()?.quantity).toBe(1);
  }, 120000);

  it('keeps the inclusions of existing customers when their plan changes them', async () => {
    await includeOneAccountPerMember();
    await new BackfillPlanApplicationBillingOfBillingSubscriptionsSlowInstanceCommand().runDataMigration(
      globalThis.testDataSource,
    );

    const applicationKey = `app:${applicationUniversalIdentifier}`;
    const [{ planApplicationBilling }] = await query<{
      planApplicationBilling: {
        planKey: string;
        metadata: Record<string, string>;
      };
    }>(
      `SELECT "planApplicationBilling" FROM core."billingSubscription" WHERE "stripeSubscriptionId" = $1`,
      [TEST_STRIPE_SUBSCRIPTION_ID],
    );

    expect(planApplicationBilling).toEqual({
      planKey: 'PRO',
      metadata: { [applicationKey]: expect.any(String) },
    });

    await query(
      `UPDATE core."billingProduct" SET metadata = metadata - $2 WHERE "stripeProductId" = $1`,
      [BASE_PRODUCT_ID, applicationKey],
    );
    await connectAccount({ handle: 'included-linkedin@apple.dev' });

    expect(findApplicationItem()).toBeUndefined();

    const response = await makeMetadataApiRequest(
      billingApplicationInclusionsOperationFactory(),
    );

    expect(response.body.data.billingApplicationInclusions).toEqual([
      expect.objectContaining({ includedInPlanQuantity: 1 }),
    ]);

    await connectAccount({ handle: 'billed-linkedin@apple.dev' });

    expect(findApplicationItem()?.quantity).toBe(1);
  }, 120000);

  it('charges a member before they take over an active account above their own inclusion', async () => {
    await includeOneAccountPerMember();

    const handle = 'taken-over-linkedin@apple.dev';
    const connectedAccountId = await connectAccount({
      handle,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
    });

    await connectAccount({
      handle: 'own-linkedin@apple.dev',
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
    });

    expect(findApplicationItem()).toBeUndefined();

    const takeOver = () =>
      connectAccount({
        handle,
        reconnectingConnectedAccountId: connectedAccountId,
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      });
    const findOwner = async () => {
      const [connectedAccount] = await query<{ userWorkspaceId: string }>(
        `SELECT "userWorkspaceId" FROM core."connectedAccount" WHERE id = $1`,
        [connectedAccountId],
      );

      return connectedAccount.userWorkspaceId;
    };

    updateSubscriptionSpy.mockRejectedValueOnce(
      new Stripe.errors.StripeCardError({
        type: 'card_error',
        message: 'Your card was declined.',
      }),
    );

    await expect(takeOver()).rejects.toMatchObject({
      code: ConnectionProviderExceptionCode.APPLICATION_CHARGE_DECLINED,
    });

    expect(await findOwner()).toBe(USER_WORKSPACE_DATA_SEED_IDS.TIM);
    expect(findApplicationItem()).toBeUndefined();

    await takeOver();

    expect(await findOwner()).toBe(USER_WORKSPACE_DATA_SEED_IDS.JANE);
    expect(findApplicationItem()?.quantity).toBe(1);
  }, 120000);

  it('notifies and lists as billed only the accounts the plan does not include', async () => {
    const notifyBillingMembersSpy = jest.spyOn(
      getAppProviderByClassName<ConnectedAccountBillingNotificationService>(
        'ConnectedAccountBillingNotificationService',
      ),
      'notifyBillingMembers',
    );
    const sendMessageSpy = jest
      .spyOn(
        getAppProviderByClassName<AgentInboxService>('AgentInboxService'),
        'sendMessage',
      )
      .mockResolvedValue({
        threadId: 'thread-id',
        toolCallId: 'tool-call-id',
        isDismissed: false,
      });

    spies.push(notifyBillingMembersSpy, sendMessageSpy);

    await query(
      `INSERT INTO core."billingProduct" ("stripeProductId", active, name, description, metadata)
       VALUES ($1, true, 'Test Application - Fully included', '', $2)`,
      [
        fullyIncludedStripeProductId,
        JSON.stringify({
          productKey: 'APPLICATION',
          priceUsageBased: 'LICENSED',
        }),
      ],
    );
    await insertMonthAndYearPrices({
      stripeProductId: fullyIncludedStripeProductId,
      monthPriceId: `price_${fullyIncludedStripeProductId}`,
      monthAmountCents: FULLY_INCLUDED_PRICE.amountCents,
    });
    await query(
      `UPDATE core."application" SET "acceptedBillingPrices" = $3::jsonb
       WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [
        applicationUniversalIdentifier,
        workspaceId,
        JSON.stringify([PRICE, FULLY_INCLUDED_PRICE]),
      ],
    );
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(workspaceId, ['flatApplicationMaps']);
    await query(
      `UPDATE core."billingProduct" SET metadata = metadata || $2::jsonb WHERE "stripeProductId" = $1`,
      [
        BASE_PRODUCT_ID,
        JSON.stringify({
          [`app:${applicationUniversalIdentifier}`]: JSON.stringify({
            prices: {
              [PRICE.universalIdentifier]: { includedPerWorkspace: 1 },
              [FULLY_INCLUDED_PRICE.universalIdentifier]: {
                isFullyIncluded: true,
              },
            },
          }),
        }),
      ],
    );

    const unusedResponse = await makeMetadataApiRequest(
      billingApplicationInclusionsOperationFactory(),
    );

    expect(unusedResponse.body.data.billingApplicationInclusions).toEqual(
      [PRICE, FULLY_INCLUDED_PRICE].map(({ universalIdentifier }) =>
        expect.objectContaining({
          billingSubscriptionItemId: null,
          priceUniversalIdentifier: universalIdentifier,
          freeQuantity: 0,
          includedInPlanQuantity: 0,
        }),
      ),
    );

    await connectAccount({ handle: 'included-linkedin@apple.dev' });

    expect(findApplicationItem()).toBeUndefined();
    expect(notifyBillingMembersSpy).not.toHaveBeenCalled();

    const response = await makeMetadataApiRequest(
      billingApplicationInclusionsOperationFactory(),
    );

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.billingApplicationInclusions).toEqual([
      {
        billingSubscriptionItemId: null,
        applicationName: 'Test Application',
        priceUniversalIdentifier: PRICE.universalIdentifier,
        pricePer: 'CONNECTED_ACCOUNT',
        freeQuantity: 0,
        includedInPlanQuantity: 1,
      },
      {
        billingSubscriptionItemId: null,
        applicationName: 'Test Application',
        priceUniversalIdentifier: FULLY_INCLUDED_PRICE.universalIdentifier,
        pricePer: 'CONNECTED_ACCOUNT',
        freeQuantity: 0,
        includedInPlanQuantity: 1,
      },
    ]);

    await connectAccount({ handle: 'billed-linkedin@apple.dev' });

    expect(findApplicationItem()?.quantity).toBe(1);
    await Promise.all(
      notifyBillingMembersSpy.mock.results.map(({ value }) => value),
    );
    expect(sendMessageSpy).toHaveBeenCalledTimes(1);
    expect(sendMessageSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        input: expect.objectContaining({
          text: expect.stringContaining(
            'connected the Fathom account billed-linkedin@apple.dev. It adds $10.00 / month to your workspace subscription.',
          ),
        }),
      }),
    );
  }, 120000);

  it('lists connected account owners only to members with billing and members permissions', async () => {
    const [application] = await query<{ id: string }>(
      `SELECT id FROM core."application" WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [applicationUniversalIdentifier, workspaceId],
    );
    const [billingSubscription] = await query<{ id: string }>(
      `SELECT "billingSubscriptionId" AS id FROM core."billingSubscriptionItem" WHERE "stripeSubscriptionItemId" = $1`,
      [BASE_SUBSCRIPTION_ITEM_ID],
    );

    await query(
      `UPDATE core."billingProduct" SET metadata = metadata || $2::jsonb WHERE "stripeProductId" = $1`,
      [
        applicationStripeProductId,
        JSON.stringify({
          applicationUniversalIdentifier,
          applicationPriceUniversalIdentifier: PRICE.universalIdentifier,
        }),
      ],
    );
    const [applicationSubscriptionItem] = await query<{ id: string }>(
      `INSERT INTO core."billingSubscriptionItem"
         ("billingSubscriptionId", "stripeSubscriptionId", "stripeProductId",
          "stripePriceId", "stripeSubscriptionItemId", quantity, metadata)
       VALUES ($1, $2, $3, $4, $5, 3, '{}')
       RETURNING id`,
      [
        billingSubscription.id,
        TEST_STRIPE_SUBSCRIPTION_ID,
        applicationStripeProductId,
        applicationMonthPriceId,
        `si_${randomUUID()}`,
      ],
    );

    await insertConnectedAccount({
      applicationId: application.id,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
    });
    await insertConnectedAccount({
      applicationId: application.id,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
    });
    await insertConnectedAccount({
      applicationId: application.id,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      scope: 'USER',
    });
    await insertConnectedAccount({
      applicationId: application.id,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      archivedAt: new Date(),
    });

    const expectedOwners = [
      {
        billingSubscriptionItemId: applicationSubscriptionItem.id,
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
        connectedAccountCount: 2,
      },
      {
        billingSubscriptionItemId: applicationSubscriptionItem.id,
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
        connectedAccountCount: 1,
      },
    ];

    const adminResponse = await makeMetadataApiRequest(
      connectedAccountOwnersOperationFactory(),
    );

    expect(adminResponse.body.errors).toBeUndefined();
    expect(
      adminResponse.body.data.billingApplicationConnectedAccountOwners,
    ).toHaveLength(expectedOwners.length);
    expect(
      adminResponse.body.data.billingApplicationConnectedAccountOwners,
    ).toEqual(expect.arrayContaining(expectedOwners));

    const memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;
    const billingOnlyRoleId = await createRoleWithPermissionFlags({
      permissionFlagKeys: [PermissionFlagType.BILLING],
    });
    const billingAndMembersRoleId = await createRoleWithPermissionFlags({
      permissionFlagKeys: [
        PermissionFlagType.BILLING,
        PermissionFlagType.WORKSPACE_MEMBERS,
      ],
    });

    try {
      await assignRoleToJony(billingOnlyRoleId);

      const billingOnlyResponse = await makeMetadataApiRequest(
        connectedAccountOwnersOperationFactory(),
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );

      expect(billingOnlyResponse.body.data).toBeNull();
      expect(billingOnlyResponse.body.errors[0].message).toBe(
        PermissionsExceptionMessage.PERMISSION_DENIED,
      );
      expect(billingOnlyResponse.body.errors[0].extensions.code).toBe(
        ErrorCode.FORBIDDEN,
      );

      await assignRoleToJony(billingAndMembersRoleId);

      const billingAndMembersResponse = await makeMetadataApiRequest(
        connectedAccountOwnersOperationFactory(),
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );

      expect(billingAndMembersResponse.body.errors).toBeUndefined();
      expect(
        billingAndMembersResponse.body.data
          .billingApplicationConnectedAccountOwners,
      ).toEqual(expect.arrayContaining(expectedOwners));
    } finally {
      await assignRoleToJony(memberRoleId);

      for (const roleId of [billingOnlyRoleId, billingAndMembersRoleId]) {
        await deleteOneRole({
          expectToFail: false,
          input: { idToDelete: roleId },
        });
      }
    }
  }, 120000);
});
