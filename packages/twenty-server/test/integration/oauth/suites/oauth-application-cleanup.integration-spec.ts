import crypto from 'crypto';

import request from 'supertest';
import { authorizeApp } from 'test/integration/graphql/suites/user-session/utils/authorize-app.util';
import {
  createCoreWorkflow,
  deleteCoreWorkflows,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { clearOAuthRateLimits } from 'test/integration/oauth/utils/clear-oauth-rate-limits.util';
import { connectOAuthClient } from 'test/integration/oauth/utils/connect-oauth-client.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { base64UrlEncode } from 'twenty-shared/utils';
import { type QueryRunner } from 'typeorm';

import { type DeleteUnreachableOAuthApplicationsCommand } from 'src/database/commands/oauth-application-cleanup/delete-unreachable-oauth-applications.command';
import { type MoveOAuthRegistrationsToStoreCardsCommand } from 'src/database/commands/oauth-application-cleanup/move-oauth-registrations-to-store-cards.command';
import { MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS } from 'src/engine/core-modules/application/application-marketplace/constants/marketplace-connect-listing-universal-identifiers.constant';
import { type ClientIdMetadataDocumentService } from 'src/engine/core-modules/application/application-oauth/client-id-metadata-document/services/client-id-metadata-document.service';
import {
  SEED_APPLE_WORKSPACE_ID,
  SEED_YCOMBINATOR_WORKSPACE_ID,
} from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const CLAUDE_CLIENT_ID = 'https://claude.ai/oauth/mcp-oauth-client-metadata';
const CLAUDE_CODE_CLIENT_ID =
  'https://claude.ai/oauth/claude-code-client-metadata';
const PER_URL_CLIENT_IDS = [CLAUDE_CLIENT_ID, CLAUDE_CODE_CLIENT_ID];
const REDIRECT_URI = 'https://example.com/callback';
const INSERTED_WORKFLOW_NAME = 'OAuth application cleanup';
const CLAUDE_CARD_IDENTIFIER =
  MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS.CLAUDE;
const AUTHORIZATION_TABLE_COMMAND_NAME =
  '2.27.0_CreateApplicationAuthorizationCoreTableFastInstanceCommand_1785681272278';

describe('Cleanup of duplicated OAuth applications (integration)', () => {
  const postToken = (body: Record<string, unknown>) =>
    request(`http://localhost:${APP_PORT}`).post('/oauth/token').send(body);

  const connect = async (clientId: string) => {
    const codeVerifier = crypto.randomBytes(32).toString('hex');
    const { data } = await authorizeApp({
      input: {
        clientId,
        redirectUrl: REDIRECT_URI,
        codeChallenge: base64UrlEncode(
          crypto.createHash('sha256').update(codeVerifier).digest(),
        ),
      },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      expectToFail: false,
    });
    const response = await postToken({
      grant_type: 'authorization_code',
      code: new URL(data.authorizeApp.redirectUrl).searchParams.get('code'),
      client_id: clientId,
      code_verifier: codeVerifier,
      redirect_uri: REDIRECT_URI,
    });

    expect(response.status).toBe(200);

    const refreshToken: string = response.body.refresh_token;

    return refreshToken;
  };

  const refresh = async (clientId: string, refreshToken: string) =>
    (
      await postToken({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: clientId,
      })
    ).status;

  const blockForMembers = async (applicationId: string) => {
    const { id: memberRoleId } = await findOneRoleByLabel({ label: 'Member' });

    await global.testDataSource.query(
      `INSERT INTO core."roleApplication"
         ("workspaceId", "universalIdentifier", "applicationId", "roleId", "authorizedApplicationId", "canAccessApplication")
       SELECT "workspaceId", gen_random_uuid(), "applicationId", id, $2, false FROM core."role" WHERE id = $1`,
      [memberRoleId, applicationId],
    );
  };

  const setOwnRoleRecordsAccess = ({
    applicationId,
    isFull,
  }: {
    applicationId: string;
    isFull: boolean;
  }) =>
    global.testDataSource.query(
      `UPDATE core."role" SET "canUpdateAllObjectRecords" = $2
       WHERE id IN (SELECT "roleId" FROM core."roleTarget" WHERE "targetApplicationId" = $1)`,
      [applicationId, isFull],
    );

  beforeEach(clearOAuthRateLimits);
  afterAll(clearOAuthRateLimits);

  describe('Moving per-URL registrations to their store card', () => {
    const findApplications = () =>
      global.testDataSource.query(
        `SELECT application.id, application.name, application."universalIdentifier",
                registration."universalIdentifier" AS "registrationIdentifier"
         FROM core."application" application
         JOIN core."applicationRegistration" registration
           ON registration.id = application."applicationRegistrationId"
         WHERE registration."oAuthClientId" = ANY($1)
            OR registration."universalIdentifier" = $2
         ORDER BY application."createdAt"`,
        [PER_URL_CLIENT_IDS, CLAUDE_CARD_IDENTIFIER],
      );

    const runMove = (options: { dryRun?: boolean } = {}) =>
      getAppProviderByClassName<MoveOAuthRegistrationsToStoreCardsCommand>(
        'MoveOAuthRegistrationsToStoreCardsCommand',
      ).run([], options);

    const deleteClaudeClients = async () => {
      await global.testDataSource.query(
        `DELETE FROM core."application" application
         USING core."applicationRegistration" registration
         WHERE registration.id = application."applicationRegistrationId"
           AND (registration."oAuthClientId" = ANY($1) OR registration."universalIdentifier" = $2)`,
        [PER_URL_CLIENT_IDS, CLAUDE_CARD_IDENTIFIER],
      );
      await global.testDataSource.query(
        `DELETE FROM core."applicationRegistration"
         WHERE "oAuthClientId" = ANY($1) OR "universalIdentifier" = $2`,
        [PER_URL_CLIENT_IDS, CLAUDE_CARD_IDENTIFIER],
      );
    };

    beforeAll(async () => {
      await deleteClaudeClients();

      const documentService =
        getAppProviderByClassName<ClientIdMetadataDocumentService>(
          'ClientIdMetadataDocumentService',
        );

      jest
        .spyOn(documentService, 'findDocument')
        .mockImplementation(async (clientId) => ({
          clientId,
          clientName: clientId === CLAUDE_CLIENT_ID ? 'Claude' : 'Claude Code',
          logoUri: null,
          redirectUris: [REDIRECT_URI],
        }));
      jest.spyOn(documentService, 'isFetchDue').mockResolvedValue(false);
    });

    afterAll(async () => {
      jest.restoreAllMocks();
      await deleteClaudeClients();
    });

    it('keeps every connection working and gives one application the identity of the card', async () => {
      for (const clientId of PER_URL_CLIENT_IDS) {
        await global.testDataSource.query(
          `INSERT INTO core."applicationRegistration"
             ("universalIdentifier", name, "oAuthClientId", "oAuthRedirectUris", "oAuthScopes", "sourceType")
           VALUES (gen_random_uuid(), 'Per URL', $1, $2, $3, 'oauth-only')`,
          [clientId, [REDIRECT_URI], ['api', 'profile']],
        );
      }

      const claudeRefreshToken = await connect(CLAUDE_CLIENT_ID);
      const claudeCodeRefreshToken = await connect(CLAUDE_CODE_CLIENT_ID);
      const [claude, claudeCode] = await findApplications();

      await blockForMembers(claudeCode.id);
      await runMove();
      expect(await findApplications()).toEqual([claude, claudeCode]);
      await global.testDataSource.query(
        `DELETE FROM core."roleApplication" WHERE "authorizedApplicationId" = $1`,
        [claudeCode.id],
      );

      await setOwnRoleRecordsAccess({
        applicationId: claudeCode.id,
        isFull: false,
      });
      await runMove();
      expect(await findApplications()).toEqual([claude, claudeCode]);
      await setOwnRoleRecordsAccess({
        applicationId: claudeCode.id,
        isFull: true,
      });

      await runMove({ dryRun: true });
      expect(await findApplications()).toEqual([claude, claudeCode]);

      await runMove();

      const movedApplications = [
        {
          id: claude.id,
          name: 'Claude',
          universalIdentifier: CLAUDE_CARD_IDENTIFIER,
          registrationIdentifier: CLAUDE_CARD_IDENTIFIER,
        },
        { ...claudeCode, registrationIdentifier: CLAUDE_CARD_IDENTIFIER },
      ];

      expect(await findApplications()).toEqual(movedApplications);
      expect(await refresh(CLAUDE_CLIENT_ID, claudeRefreshToken)).toBe(200);
      expect(await refresh(CLAUDE_CODE_CLIENT_ID, claudeCodeRefreshToken)).toBe(
        200,
      );

      await runMove();
      expect(await findApplications()).toEqual(movedApplications);

      const lastUsedBeforeReconnecting = await findLastUsedAt(claudeCode.id);

      await connect(CLAUDE_CODE_CLIENT_ID);
      expect(await findApplications()).toEqual(movedApplications);
      expect(await findLastUsedAt(claudeCode.id)).toEqual(
        lastUsedBeforeReconnecting,
      );
    });

    const findLastUsedAt = async (applicationId: string) => {
      const [authorization] = await global.testDataSource.query(
        `SELECT "lastUsedAt" FROM core."applicationAuthorization" WHERE "applicationId" = $1`,
        [applicationId],
      );

      return authorization.lastUsedAt;
    };
  });

  describe('Deleting unreachable applications', () => {
    const clientIds: string[] = [];
    let authorizationTableCreatedAt: string;

    const connectSelfRegisteredClient = async () => {
      const registration = await request(`http://localhost:${APP_PORT}`)
        .post('/oauth/register')
        .send({ client_name: 'Codex', redirect_uris: [REDIRECT_URI] })
        .expect(201);
      const clientId: string = registration.body.client_id;

      clientIds.push(clientId);

      const refreshToken = await connect(clientId);
      const [application] = await global.testDataSource.query(
        `SELECT application.id FROM core."application" application
         JOIN core."applicationRegistration" registration
           ON registration.id = application."applicationRegistrationId"
         WHERE registration."oAuthClientId" = $1`,
        [clientId],
      );

      return { clientId, refreshToken, applicationId: application.id };
    };

    const age = async (applicationId: string) => {
      await global.testDataSource.query(
        `UPDATE core."application" SET "createdAt" = now() - interval '1 year' WHERE id = $1`,
        [applicationId],
      );
      await global.testDataSource.query(
        `UPDATE core."applicationAuthorization" SET "lastUsedAt" = now() - interval '61 days' WHERE "applicationId" = $1`,
        [applicationId],
      );
    };

    const findRemainingIds = async (applicationIds: string[]) =>
      (
        await global.testDataSource.query(
          `SELECT id FROM core."application" WHERE id = ANY($1)`,
          [applicationIds],
        )
      ).map(({ id }: { id: string }) => id);

    const setAuthorizationTableAge = (interval: string) =>
      global.testDataSource.query(
        `UPDATE core."upgradeMigration" SET "createdAt" = now() - $2::interval
         WHERE name = $1 AND "workspaceId" IS NULL`,
        [AUTHORIZATION_TABLE_COMMAND_NAME, interval],
      );

    const runDelete = (options: { dryRun?: boolean } = {}) =>
      getAppProviderByClassName<DeleteUnreachableOAuthApplicationsCommand>(
        'DeleteUnreachableOAuthApplicationsCommand',
      ).run([], {
        ...options,
        workspaceId: new Set([SEED_APPLE_WORKSPACE_ID]),
      });

    const runDeleteDuring = async (
      change: (queryRunner: QueryRunner) => Promise<unknown>,
    ) => {
      const queryRunner = global.testDataSource.createQueryRunner();

      await queryRunner.startTransaction();

      try {
        await change(queryRunner);

        const deletion = runDelete();

        await expectEventually(async () => {
          const waitingQueries = await global.testDataSource.query(
            `SELECT 1 FROM pg_stat_activity
             WHERE datname = current_database() AND wait_event_type = 'Lock'
               AND query LIKE '%applicationAuthorization%'`,
          );

          expect(waitingQueries).toHaveLength(1);
        });
        await queryRunner.commitTransaction();
        await deletion;
      } finally {
        if (queryRunner.isTransactionActive) {
          await queryRunner.rollbackTransaction();
        }
        await queryRunner.release();
      }
    };

    const insertWorkflowNaming = ({
      applicationId,
      workspaceId,
      queryRunner,
    }: {
      applicationId: string;
      workspaceId: string;
      queryRunner?: QueryRunner;
    }) =>
      (queryRunner ?? global.testDataSource).query(
        `INSERT INTO core."workflow" ("workspaceId", "universalIdentifier", "applicationId", name, "runAs")
         SELECT id, gen_random_uuid(), "workspaceCustomApplicationId", $2, $3::jsonb
         FROM core."workspace" WHERE id = $1`,
        [
          workspaceId,
          INSERTED_WORKFLOW_NAME,
          JSON.stringify({
            authority: { type: 'application' },
            limits: [{ type: 'application', applicationId }],
          }),
        ],
      );

    const insertConversationTriggerNaming = async ({
      applicationId,
      workspaceId,
    }: {
      applicationId: string;
      workspaceId: string;
    }): Promise<string> => {
      const [{ id }] = await global.testDataSource.query(
        `INSERT INTO core."trigger"
           ("workspaceId", "universalIdentifier", "applicationId", type, settings, "inboxThreadId", "targetSettings")
         SELECT id, gen_random_uuid(), "workspaceCustomApplicationId", 'CRON', '{"pattern":"0 9 * * 1"}', gen_random_uuid(), $2::jsonb
         FROM core."workspace" WHERE id = $1
         RETURNING id`,
        [
          workspaceId,
          JSON.stringify({ instructions: 'Follow up', applicationId }),
        ],
      );

      return id;
    };

    beforeAll(async () => {
      [{ createdAt: authorizationTableCreatedAt }] =
        await global.testDataSource.query(
          `SELECT "createdAt"::text FROM core."upgradeMigration" WHERE name = $1 AND "workspaceId" IS NULL`,
          [AUTHORIZATION_TABLE_COMMAND_NAME],
        );
    });

    afterAll(async () => {
      // The server reads the version of the instance from the order of these dates
      await global.testDataSource.query(
        `UPDATE core."upgradeMigration" SET "createdAt" = $2::timestamptz WHERE name = $1 AND "workspaceId" IS NULL`,
        [AUTHORIZATION_TABLE_COMMAND_NAME, authorizationTableCreatedAt],
      );
      await global.testDataSource.query(
        `DELETE FROM core."workflow" WHERE name = $1`,
        [INSERTED_WORKFLOW_NAME],
      );
      await global.testDataSource.query(
        `DELETE FROM core."application" application
         USING core."applicationRegistration" registration
         WHERE registration.id = application."applicationRegistrationId"
           AND registration."oAuthClientId" = ANY($1)`,
        [clientIds],
      );
      await global.testDataSource.query(
        `DELETE FROM core."applicationRegistration" WHERE "oAuthClientId" = ANY($1)`,
        [clientIds],
      );
    });

    it('refuses to run before authorizations cover a full refresh token lifetime', async () => {
      await setAuthorizationTableAge('10 days');

      await expect(runDelete({ dryRun: true })).rejects.toThrow(
        'Application authorizations have not been recorded',
      );
    });

    it('deletes only the applications nobody can use, restrict or own data through', async () => {
      await setAuthorizationTableAge('90 days');

      const live = await connectSelfRegisteredClient();
      const unreachable = await connectSelfRegisteredClient();
      const blocked = await connectSelfRegisteredClient();
      const owner = await connectSelfRegisteredClient();
      const limited = await connectSelfRegisteredClient();
      const applicationIds = [live, unreachable, blocked, owner, limited].map(
        ({ applicationId }) => applicationId,
      );
      const [{ roleId: unreachableRoleId }] = await global.testDataSource.query(
        `SELECT "roleId" FROM core."roleTarget" WHERE "targetApplicationId" = $1`,
        [unreachable.applicationId],
      );

      for (const { applicationId } of [unreachable, blocked, owner, limited]) {
        await age(applicationId);
      }

      await setOwnRoleRecordsAccess({
        applicationId: limited.applicationId,
        isFull: false,
      });

      await blockForMembers(blocked.applicationId);
      await global.testDataSource.query(
        `INSERT INTO core."keyValuePair" ("workspaceId", "applicationId", key, type)
         VALUES ($1, $2, 'cleanup-test', 'APPLICATION_VARIABLE')`,
        [SEED_APPLE_WORKSPACE_ID, owner.applicationId],
      );

      await runDelete({ dryRun: true });
      expect((await findRemainingIds(applicationIds)).sort()).toEqual(
        [...applicationIds].sort(),
      );

      await runDelete();
      expect((await findRemainingIds(applicationIds)).sort()).toEqual(
        [live, blocked, owner, limited]
          .map(({ applicationId }) => applicationId)
          .sort(),
      );
      expect(
        await global.testDataSource.query(
          `SELECT id FROM core."role" WHERE id = $1`,
          [unreachableRoleId],
        ),
      ).toEqual([]);
      expect(await refresh(live.clientId, live.refreshToken)).toBe(200);
    });

    it('keeps an application a member signs in to while the command runs', async () => {
      await setAuthorizationTableAge('90 days');

      const { applicationId } = await connectSelfRegisteredClient();

      await age(applicationId);

      await runDeleteDuring((queryRunner) =>
        queryRunner.query(
          `UPDATE core."applicationAuthorization" SET "lastUsedAt" = now() WHERE "applicationId" = $1`,
          [applicationId],
        ),
      );

      expect(await findRemainingIds([applicationId])).toEqual([applicationId]);
    });

    it('keeps an application only while a workflow of its workspace runs through it', async () => {
      await setAuthorizationTableAge('90 days');

      const author = await connectSelfRegisteredClient();
      const unused = await connectSelfRegisteredClient();
      const namedElsewhere = await connectSelfRegisteredClient();
      const applicationIds = [author, unused, namedElsewhere].map(
        ({ applicationId }) => applicationId,
      );
      const { coreWorkflowId } = await createCoreWorkflow({
        name: 'Created by an OAuth client',
        token: await connectOAuthClient({
          clientId: author.clientId,
          token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
        }),
      });

      await insertWorkflowNaming({
        applicationId: namedElsewhere.applicationId,
        workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
      });

      for (const applicationId of applicationIds) {
        await age(applicationId);
      }

      await runDelete();
      expect(await findRemainingIds(applicationIds)).toEqual([
        author.applicationId,
      ]);

      await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
      await runDelete();
      expect(await findRemainingIds(applicationIds)).toEqual([]);
    });

    it('keeps an application only while a conversation trigger of its workspace runs through it', async () => {
      await setAuthorizationTableAge('90 days');

      const subscribed = await connectSelfRegisteredClient();
      const subscribedElsewhere = await connectSelfRegisteredClient();
      const applicationIds = [subscribed, subscribedElsewhere].map(
        ({ applicationId }) => applicationId,
      );
      const triggerId = await insertConversationTriggerNaming({
        applicationId: subscribed.applicationId,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      });
      const otherWorkspaceTriggerId = await insertConversationTriggerNaming({
        applicationId: subscribedElsewhere.applicationId,
        workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
      });

      try {
        for (const applicationId of applicationIds) {
          await age(applicationId);
        }

        await runDelete();
        expect(await findRemainingIds(applicationIds)).toEqual([
          subscribed.applicationId,
        ]);
      } finally {
        await global.testDataSource.query(
          `DELETE FROM core."trigger" WHERE id = ANY($1)`,
          [[triggerId, otherWorkspaceTriggerId]],
        );
      }

      await runDelete();
      expect(await findRemainingIds(applicationIds)).toEqual([]);
    });

    it('keeps an application a workflow names while the command runs', async () => {
      await setAuthorizationTableAge('90 days');

      const { applicationId } = await connectSelfRegisteredClient();

      await age(applicationId);
      await runDeleteDuring(async (queryRunner) => {
        await queryRunner.query(
          `SELECT id FROM core."applicationAuthorization" WHERE "applicationId" = $1 FOR UPDATE`,
          [applicationId],
        );
        await insertWorkflowNaming({
          applicationId,
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          queryRunner,
        });
      });

      expect(await findRemainingIds([applicationId])).toEqual([applicationId]);
    });
  });
});
