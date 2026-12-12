import { randomUUID } from 'crypto';

import request from 'supertest';
import { setupGoogleMock } from 'test/integration/google/mocks/setup-google-mock.util';
import { buildAppleWorkspaceOrigin } from 'test/integration/graphql/utils/build-apple-workspace-origin.util';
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
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { type ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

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

    const startAuthorization = async (transientToken: string) => {
      const response = await client
        .get(path)
        .set(await buildSignedInBrowserHeaders({ transientToken }))
        .query({ transientToken })
        .expect(302);

      return new URL(response.headers.location);
    };

    const completeAuthorization = async ({
      state,
      isSignedIn = true,
    }: {
      state: string;
      isSignedIn?: boolean;
    }) => {
      const { transientToken } = JSON.parse(state);
      const response = await client
        .get(`${path}/get-access-token`)
        .set(
          isSignedIn
            ? await buildSignedInBrowserHeaders({ transientToken })
            : {},
        )
        .query({ code: 'mock-authorization-code', state })
        .expect(302);

      return new URL(response.headers.location);
    };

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
      const redirect = await startAuthorization(
        await generateMemberTransientToken(),
      );

      expect(redirect.hostname).toBe(appleWorkspaceHostname);
      expect(redirect.searchParams.get('errorMessage')).toBe(
        'You do not have permission to connect accounts',
      );
      expect(await findConnectedAccount()).toBeNull();
    });

    it('connects an account when the role grants account syncing access', async () => {
      await setAccountPermission(true);

      const authorizationUrl = await startAuthorization(
        await generateMemberTransientToken(),
      );

      expect(authorizationUrl.hostname).toBe(authorizationHostname);

      const state = authorizationUrl.searchParams.get('state');

      assertIsDefinedOrThrow(state);

      const redirect = await completeAuthorization({ state });
      const connectedAccount = await findConnectedAccount();

      expect(redirect.searchParams.has('errorMessage')).toBe(false);
      expect(connectedAccount).toMatchObject({
        handle,
        provider,
        userWorkspaceId,
      });
    });

    it('rejects starting OAuth in a browser not signed in as the requesting user', async () => {
      await setAccountPermission(true);

      const response = await client
        .get(path)
        .query({ transientToken: await generateMemberTransientToken() })
        .expect(302);
      const redirect = new URL(response.headers.location);

      expect(redirect.hostname).not.toBe(authorizationHostname);
      expect(redirect.searchParams.get('errorMessage')).toBe(
        'Account connection must happen in a browser signed in as the requesting user',
      );
    });

    it('rejects completing OAuth in a browser not signed in as the requesting user', async () => {
      await setAccountPermission(true);

      const authorizationUrl = await startAuthorization(
        await generateMemberTransientToken(),
      );
      const state = authorizationUrl.searchParams.get('state');

      assertIsDefinedOrThrow(state);

      const redirect = await completeAuthorization({
        state,
        isSignedIn: false,
      });

      expect(redirect.searchParams.get('errorMessage')).toBe(
        'Account connection must happen in a browser signed in as the requesting user',
      );
      expect(await findConnectedAccount()).toBeNull();
    });

    it('finishes a server host callback on the workspace host that holds the session', async () => {
      await setAccountPermission(true);

      const authorizationUrl = await startAuthorization(
        await generateMemberTransientToken(),
      );
      const state = authorizationUrl.searchParams.get('state');

      assertIsDefinedOrThrow(state);

      const response = await client
        .get(`${path}/get-access-token`)
        .set(
          'Host',
          new URL(
            getAppProviderByClassName<TwentyConfigService>(
              'TwentyConfigService',
            ).get('SERVER_URL'),
          ).host,
        )
        .query({ code: 'mock-authorization-code', state })
        .expect(302);
      const redirect = new URL(response.headers.location);

      expect(redirect.hostname).toBe(appleWorkspaceHostname);
      expect(redirect.pathname).toBe(`${path}/get-access-token`);
      expect(redirect.searchParams.get('state')).toBe(state);
      expect(await findConnectedAccount()).toBeNull();
    });

    it('rejects saving an account when permission is revoked during OAuth', async () => {
      await setAccountPermission(true);

      const authorizationUrl = await startAuthorization(
        await generateMemberTransientToken(),
      );

      expect(authorizationUrl.hostname).toBe(authorizationHostname);

      const state = authorizationUrl.searchParams.get('state');

      assertIsDefinedOrThrow(state);
      await setAccountPermission(false);

      const redirect = await completeAuthorization({ state });

      expect(redirect.hostname).toBe(appleWorkspaceHostname);
      expect(redirect.searchParams.get('errorMessage')).toBe(
        'You do not have permission to connect accounts',
      );
      expect(await findConnectedAccount()).toBeNull();
    });

    describe('when another member already connected the mailbox', () => {
      const connect = async (token?: string) => {
        const authorizationUrl = await startAuthorization(
          await generateMemberTransientToken(token),
        );
        const state = authorizationUrl.searchParams.get('state');

        assertIsDefinedOrThrow(state);

        return completeAuthorization({ state });
      };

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
