import { randomUUID } from 'crypto';

import request from 'supertest';
import { setupGoogleMock } from 'test/integration/google/mocks/setup-google-mock.util';
import { buildAppleWorkspaceOrigin } from 'test/integration/graphql/utils/build-apple-workspace-origin.util';
import { setUserWorkspaceSuspendedAt } from 'test/integration/graphql/utils/set-user-workspace-suspended-at.util';
import { buildSignedInBrowserHeaders } from 'test/integration/metadata/suites/connection-provider/utils/build-signed-in-browser-headers.util';
import { upsertPermissionFlags } from 'test/integration/metadata/suites/role-permission-flag/utils/upsert-permission-flags.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { setupMicrosoftMock } from 'test/integration/microsoft/mocks/setup-microsoft-mock.util';
import { generateTransientTokenResponse } from 'test/integration/utils/generate-transient-token.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { disconnectConnectedAccount } from 'test/integration/utils/query-messaging.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { PermissionFlagType } from 'twenty-shared/constants';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { USER_SESSION_COOKIE_NAME } from 'src/engine/core-modules/user-session/constants/user-session-cookie-name.constant';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { type ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const NAVIGATION_HEADERS = { 'Sec-Fetch-Mode': 'navigate' };
const BROWSER_NOT_SIGNED_IN_MESSAGE =
  'Account connection must run in a browser signed in as the requesting user';

describe.each([
  {
    provider: ConnectedAccountProvider.GOOGLE,
    path: '/auth/google-apis',
    authorizationHostname: 'accounts.google.com',
    setupProviderMock: setupGoogleMock,
  },
  {
    provider: ConnectedAccountProvider.MICROSOFT,
    path: '/auth/microsoft-apis',
    authorizationHostname: 'login.microsoftonline.com',
    setupProviderMock: setupMicrosoftMock,
  },
])(
  '$provider connected account OAuth permissions (integration)',
  ({ provider, path, authorizationHostname, setupProviderMock }) => {
    const handle = `oauth-permission-${randomUUID()}@apple.dev`;
    const client = request(`http://localhost:${APP_PORT}`);
    const appleWorkspaceHost = new URL(buildAppleWorkspaceOrigin()).host;
    const appleWorkspaceHostname = new URL(buildAppleWorkspaceOrigin())
      .hostname;

    setupProviderMock({ handle });

    let roleId: string | undefined;
    let originalRoleId: string | undefined;
    let userWorkspaceId: string;

    const setAccountPermission = async (isAllowed: boolean) => {
      assertIsDefinedOrThrow(roleId);

      await upsertPermissionFlags({
        input: {
          roleId,
          permissionFlagKeys: isAllowed
            ? [PermissionFlagType.CONNECTED_ACCOUNTS]
            : [],
        },
      });
    };

    const generateMemberTransientToken = async (
      token = APPLE_JONY_MEMBER_ACCESS_TOKEN,
    ) => {
      const { data } = await generateTransientTokenResponse({ token });

      return data.generateTransientToken.transientToken.token;
    };

    const findConnectedAccounts = () =>
      getCoreRepository<ConnectedAccountEntity>(ConnectedAccountEntity).findBy({
        handle,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        provider,
      });

    const findConnectedAccount = async () =>
      (await findConnectedAccounts())[0] ?? null;

    const startAuthorization = async ({
      transientToken,
      browserHeaders,
    }: {
      transientToken: string;
      browserHeaders: Record<string, string>;
    }) => {
      const response = await client
        .get(path)
        .set(browserHeaders)
        .query({ transientToken })
        .expect(302);

      return new URL(response.headers.location);
    };

    const startAuthorizationOrThrow = async (transientToken: string) => {
      const browserHeaders = await buildSignedInBrowserHeaders({
        transientToken,
      });
      const authorizationUrl = await startAuthorization({
        transientToken,
        browserHeaders,
      });
      const state = authorizationUrl.searchParams.get('state');

      expect(authorizationUrl.hostname).toBe(authorizationHostname);
      assertIsDefinedOrThrow(state);

      return { state, browserHeaders };
    };

    const completeAuthorization = async ({
      state,
      browserHeaders,
      host,
    }: {
      state: string;
      browserHeaders: Record<string, string>;
      host?: string;
    }) => {
      const response = await client
        .get(`${path}/get-access-token`)
        .set({ ...browserHeaders, ...(isDefined(host) ? { Host: host } : {}) })
        .query({ code: 'mock-authorization-code', state })
        .expect(302);

      return new URL(response.headers.location);
    };

    const buildAdminBrowserHeaders = async () =>
      buildSignedInBrowserHeaders({
        transientToken: await generateMemberTransientToken(
          APPLE_JANE_ADMIN_ACCESS_TOKEN,
        ),
      });

    beforeAll(async () => {
      originalRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;
      userWorkspaceId = (
        await getCoreRepository<UserWorkspaceEntity>(
          UserWorkspaceEntity,
        ).findOneByOrFail({
          userId: USER_DATA_SEED_IDS.JONY,
          workspaceId: SEED_APPLE_WORKSPACE_ID,
        })
      ).id;

      const { data } = await createOneRole({
        input: {
          label: `Account sync permissions ${randomUUID()}`,
          canUpdateAllSettings: false,
          canAccessAllTools: false,
          canReadAllObjectRecords: false,
          canUpdateAllObjectRecords: false,
          canSoftDeleteAllObjectRecords: false,
          canDestroyAllObjectRecords: false,
          canBeAssignedToUsers: true,
        },
      });

      roleId = data.createOneRole.id;

      await updateWorkspaceMemberRole({
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
          roleId,
        },
      });
    });

    beforeEach(async () => {
      await setAccountPermission(false);
    });

    afterEach(async () => {
      const connectedAccounts = await findConnectedAccounts();

      if (connectedAccounts.length === 0) {
        return;
      }

      await getAppProviderByClassName<ConnectedAccountMetadataService>(
        'ConnectedAccountMetadataService',
      ).deleteMany({
        ids: connectedAccounts.map(({ id }) => id),
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      });
      await waitForAllJobsToFinish();
    });

    afterAll(async () => {
      if (isDefined(originalRoleId)) {
        await updateWorkspaceMemberRole({
          input: {
            workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
            roleId: originalRoleId,
          },
        });
      }

      if (isDefined(roleId)) {
        await deleteOneRole({ input: { idToDelete: roleId } });
      }
    });

    it('rejects starting OAuth for a role without account syncing access', async () => {
      const transientToken = await generateMemberTransientToken();
      const redirect = await startAuthorization({
        transientToken,
        browserHeaders: await buildSignedInBrowserHeaders({ transientToken }),
      });

      expect(redirect.hostname).toBe(appleWorkspaceHostname);
      expect(redirect.searchParams.get('errorMessage')).toBe(
        'You do not have permission to connect accounts',
      );
      expect(await findConnectedAccount()).toBeNull();
    });

    it('connects an account when the role grants account syncing access', async () => {
      await setAccountPermission(true);

      const redirect = await completeAuthorization(
        await startAuthorizationOrThrow(await generateMemberTransientToken()),
      );
      const connectedAccount = await findConnectedAccount();

      expect(redirect.searchParams.has('errorMessage')).toBe(false);
      expect(connectedAccount).toMatchObject({
        handle,
        provider,
        userWorkspaceId,
      });
    });

    it('rejects starting OAuth in a browser without a session', async () => {
      await setAccountPermission(true);

      const redirect = await startAuthorization({
        transientToken: await generateMemberTransientToken(),
        browserHeaders: NAVIGATION_HEADERS,
      });

      expect(redirect.hostname).toBe(appleWorkspaceHostname);
      expect(redirect.searchParams.get('errorMessage')).toBe(
        BROWSER_NOT_SIGNED_IN_MESSAGE,
      );
    });

    it('rejects starting OAuth in a browser signed in as another user', async () => {
      await setAccountPermission(true);

      const redirect = await startAuthorization({
        transientToken: await generateMemberTransientToken(),
        browserHeaders: await buildAdminBrowserHeaders(),
      });

      expect(redirect.searchParams.get('errorMessage')).toBe(
        BROWSER_NOT_SIGNED_IN_MESSAGE,
      );
    });

    it('rejects completing OAuth in a browser without a session', async () => {
      await setAccountPermission(true);

      const { state } = await startAuthorizationOrThrow(
        await generateMemberTransientToken(),
      );

      const redirect = await completeAuthorization({
        state,
        browserHeaders: NAVIGATION_HEADERS,
        host: appleWorkspaceHost,
      });

      expect(redirect.searchParams.get('errorMessage')).toBe(
        BROWSER_NOT_SIGNED_IN_MESSAGE,
      );
      expect(await findConnectedAccount()).toBeNull();
    });

    it('rejects completing OAuth in a browser signed in as another user', async () => {
      await setAccountPermission(true);

      const { state } = await startAuthorizationOrThrow(
        await generateMemberTransientToken(),
      );

      const redirect = await completeAuthorization({
        state,
        browserHeaders: await buildAdminBrowserHeaders(),
        host: appleWorkspaceHost,
      });

      expect(redirect.searchParams.get('errorMessage')).toBe(
        BROWSER_NOT_SIGNED_IN_MESSAGE,
      );
      expect(await findConnectedAccount()).toBeNull();
    });

    it.each([
      { session: 'no', headers: NAVIGATION_HEADERS },
      {
        session: 'an expired',
        headers: {
          ...NAVIGATION_HEADERS,
          Cookie: `${USER_SESSION_COOKIE_NAME}=sess_expired`,
        },
      },
    ])(
      'sends a server host callback with $session session to the workspace host',
      async ({ headers }) => {
        await setAccountPermission(true);

        const { state } = await startAuthorizationOrThrow(
          await generateMemberTransientToken(),
        );

        const redirect = await completeAuthorization({
          state,
          browserHeaders: headers,
          host: new URL(
            getAppProviderByClassName<TwentyConfigService>(
              'TwentyConfigService',
            ).get('SERVER_URL'),
          ).host,
        });

        expect(redirect.hostname).toBe(appleWorkspaceHostname);
        expect(redirect.pathname).toBe(`${path}/get-access-token`);
        expect(redirect.searchParams.get('state')).toBe(state);
        expect(await findConnectedAccount()).toBeNull();
      },
    );

    it('rejects saving an account when permission is revoked during OAuth', async () => {
      await setAccountPermission(true);

      const authorization = await startAuthorizationOrThrow(
        await generateMemberTransientToken(),
      );

      await setAccountPermission(false);

      const redirect = await completeAuthorization(authorization);

      expect(redirect.hostname).toBe(appleWorkspaceHostname);
      expect(redirect.searchParams.get('errorMessage')).toBe(
        'You do not have permission to connect accounts',
      );
      expect(await findConnectedAccount()).toBeNull();
    });

    it('rejects saving an account when the member is suspended during OAuth', async () => {
      await setAccountPermission(true);

      const authorization = await startAuthorizationOrThrow(
        await generateMemberTransientToken(),
      );

      await setUserWorkspaceSuspendedAt({
        userWorkspaceId,
        suspendedAt: new Date(),
      });

      try {
        const redirect = await completeAuthorization(authorization);

        expect(redirect.hostname).toBe(appleWorkspaceHostname);
        expect(redirect.searchParams.get('errorMessage')).toBe(
          'User is suspended in this workspace',
        );
        expect(await findConnectedAccount()).toBeNull();
      } finally {
        await setUserWorkspaceSuspendedAt({
          userWorkspaceId,
          suspendedAt: null,
        });
      }
    });

    describe('when another member already connected the mailbox', () => {
      const connect = async (token?: string) =>
        completeAuthorization(
          await startAuthorizationOrThrow(
            await generateMemberTransientToken(token),
          ),
        );

      let adminConnectedAccountId: string;

      beforeEach(async () => {
        await setAccountPermission(true);
        await connect(APPLE_JANE_ADMIN_ACCESS_TOKEN);

        const adminConnectedAccount = await findConnectedAccount();

        assertIsDefinedOrThrow(adminConnectedAccount);
        adminConnectedAccountId = adminConnectedAccount.id;
      });

      it('rejects the connection and names the member who owns it', async () => {
        const redirect = await connect();

        expect(redirect.searchParams.get('errorMessage')).toBe(
          `${handle} is already connected by Jane Austen. Ask them to reconnect it from Settings > Accounts.`,
        );
        expect((await findConnectedAccounts()).map(({ id }) => id)).toEqual([
          adminConnectedAccountId,
        ]);
      });

      it('connects once the other member has disconnected it', async () => {
        await disconnectConnectedAccount(adminConnectedAccountId);

        const redirect = await connect();

        expect(redirect.searchParams.has('errorMessage')).toBe(false);
        expect(
          (await findConnectedAccounts()).find(
            (connectedAccount) => !isDefined(connectedAccount.archivedAt),
          ),
        ).toMatchObject({ userWorkspaceId });
      });
    });
  },
);
