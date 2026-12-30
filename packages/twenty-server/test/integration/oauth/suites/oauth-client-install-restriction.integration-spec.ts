import crypto from 'crypto';

import gql from 'graphql-tag';
import request from 'supertest';
import { authorizeApp } from 'test/integration/graphql/suites/user-session/utils/authorize-app.util';
import { updateWorkspace } from 'test/integration/graphql/utils/update-workspace.util';
import { findApplicationGrantRole } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { clearOAuthRateLimits } from 'test/integration/oauth/utils/clear-oauth-rate-limits.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { base64UrlEncode } from 'twenty-shared/utils';

import { DECLINED_INSTALL_REQUEST_COOLDOWN_MS } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/constants/declined-install-request-cooldown-ms.constant';
import { MAX_PENDING_INSTALL_REQUESTS_PER_MEMBER } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/constants/max-pending-install-requests-per-member.constant';
import { type StaleRegistrationCleanupService } from 'src/engine/core-modules/application/application-oauth/stale-registration-cleanup/services/stale-registration-cleanup.service';
import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const REDIRECT_URI = 'https://example.com/callback';
const CLIENT_NAME = 'Claude';

type OAuthClient = { clientId: string; universalIdentifier: string };

describe('Restricting OAuth clients to the ones installed by an admin', () => {
  const baseUrl = `http://localhost:${APP_PORT}`;
  const registeredClients: OAuthClient[] = [];

  let client: OAuthClient;

  const registerClient = async (): Promise<OAuthClient> => {
    await clearOAuthRateLimits();

    const { body } = await request(baseUrl)
      .post('/oauth/register')
      .send({ client_name: CLIENT_NAME, redirect_uris: [REDIRECT_URI] })
      .expect(201);
    const [{ universalIdentifier }] = await global.testDataSource.query(
      `SELECT "universalIdentifier" FROM core."applicationRegistration" WHERE "oAuthClientId" = $1`,
      [body.client_id],
    );
    const registeredClient = { clientId: body.client_id, universalIdentifier };

    registeredClients.push(registeredClient);

    return registeredClient;
  };

  const setRestricted = (isOAuthClientInstallRestricted: boolean) =>
    updateWorkspace({ data: { isOAuthClientInstallRestricted } });

  const authorize = async ({
    token,
    expectToFail = false,
  }: {
    token: string;
    expectToFail?: boolean;
  }) => {
    const codeVerifier = crypto.randomBytes(32).toString('hex');
    const { data, errors } = await authorizeApp({
      input: {
        clientId: client.clientId,
        redirectUrl: REDIRECT_URI,
        codeChallenge: base64UrlEncode(
          crypto.createHash('sha256').update(codeVerifier).digest(),
        ),
      },
      token,
      expectToFail,
    });

    return {
      errors,
      codeVerifier,
      code: data?.authorizeApp
        ? new URL(data.authorizeApp.redirectUrl).searchParams.get('code')
        : null,
    };
  };

  const exchange = ({
    code,
    codeVerifier,
  }: {
    code: string | null;
    codeVerifier: string;
  }) =>
    request(baseUrl).post('/oauth/token').send({
      client_id: client.clientId,
      grant_type: 'authorization_code',
      code,
      code_verifier: codeVerifier,
      redirect_uri: REDIRECT_URI,
    });

  const connect = async (token: string) =>
    exchange(await authorize({ token })).expect(200);

  const findRequestStatus = async () => {
    const { body } = await makeMetadataApiRequest(
      {
        query: gql`
          query OAuthClientInstallRequestStatus($clientId: String!) {
            oAuthClientInstallRequestStatus(clientId: $clientId)
          }
        `,
        variables: { clientId: client.clientId },
      },
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    return body.data.oAuthClientInstallRequestStatus;
  };

  const requestInstall = async (clientId = client.clientId) => {
    const { body } = await makeMetadataApiRequest(
      {
        query: gql`
          mutation RequestOAuthClientInstall($clientId: String!) {
            requestOAuthClientInstall(clientId: $clientId)
          }
        `,
        variables: { clientId },
      },
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    return body;
  };

  const findPendingRequests = async (token?: string) => {
    const { body } = await makeMetadataApiRequest(
      {
        query: gql`
          query PendingOAuthClientInstallRequests {
            pendingOAuthClientInstallRequests {
              id
              redirectUris
              applicationRegistration {
                name
                isVerified
                isClaimingVerifiedClientName
              }
            }
          }
        `,
      },
      token,
    );

    return body;
  };

  const reviewRequest = async ({
    decision,
    id,
    token,
  }: {
    decision: 'accept' | 'decline';
    id: string;
    token?: string;
  }) => {
    const { body } = await makeMetadataApiRequest(
      {
        query:
          decision === 'accept'
            ? gql`
                mutation AcceptOAuthClientInstallRequest($id: UUID!) {
                  acceptOAuthClientInstallRequest(id: $id)
                }
              `
            : gql`
                mutation DeclineOAuthClientInstallRequest($id: UUID!) {
                  declineOAuthClientInstallRequest(id: $id)
                }
              `,
        variables: { id },
      },
      token,
    );

    return body;
  };

  const countInstalledApplications = async () => {
    const [{ count }] = await global.testDataSource.query(
      `SELECT COUNT(*)::int AS count FROM core.application WHERE "universalIdentifier" = $1 AND "workspaceId" = $2 AND "deletedAt" IS NULL`,
      [client.universalIdentifier, SEED_APPLE_WORKSPACE_ID],
    );

    return count;
  };

  const findInstalledClientRole = async () => {
    const [{ id }] = await global.testDataSource.query(
      `SELECT id FROM core.application WHERE "universalIdentifier" = $1 AND "workspaceId" = $2 AND "deletedAt" IS NULL`,
      [client.universalIdentifier, SEED_APPLE_WORKSPACE_ID],
    );

    return findApplicationGrantRole({
      applicationId: id,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    });
  };

  beforeEach(async () => {
    client = await registerClient();
    await setRestricted(true);
  });

  afterEach(async () => {
    await setRestricted(false);

    for (const { clientId, universalIdentifier } of registeredClients.splice(
      0,
    )) {
      await global.testDataSource.query(
        `DELETE FROM core."appToken" WHERE context->>'clientId' = $1`,
        [clientId],
      );
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier: universalIdentifier,
      });
    }
  });

  it('lets a member connect any client by default', async () => {
    await setRestricted(false);

    expect(await findRequestStatus()).toBe('NOT_NEEDED');
    await connect(APPLE_JONY_MEMBER_ACCESS_TOKEN);
    expect(await countInstalledApplications()).toBe(1);
  });

  it('refuses the consent of a member to a client that is not installed', async () => {
    const { code, errors } = await authorize({
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      expectToFail: true,
    });

    expect(code).toBeNull();
    expect(errors[0].extensions.userFriendlyMessage).toBe(
      'This application is not installed in this workspace. Ask an admin to install it first.',
    );
    expect(await findRequestStatus()).toBe('CAN_REQUEST');
  });

  it('refuses a code issued to a member before the restriction', async () => {
    await setRestricted(false);
    const authorization = await authorize({
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    await setRestricted(true);

    const { status, body } = await exchange(authorization);

    expect(status).toBe(400);
    expect(body.error).toBe('invalid_grant');
    expect(await countInstalledApplications()).toBe(0);
  });

  it('keeps clients that are already installed', async () => {
    await setRestricted(false);
    await connect(APPLE_JONY_MEMBER_ACCESS_TOKEN);
    await setRestricted(true);

    expect(await findRequestStatus()).toBe('NOT_NEEDED');
    await connect(APPLE_JONY_MEMBER_ACCESS_TOKEN);
  });

  it('installs the client when an admin connects it, which settles pending requests', async () => {
    await requestInstall();
    await connect(APPLE_JANE_ADMIN_ACCESS_TOKEN);

    const { data } = await findPendingRequests();

    expect(data.pendingOAuthClientInstallRequests).toEqual([]);
    await connect(APPLE_JONY_MEMBER_ACCESS_TOKEN);
  });

  it('installs the client once an admin accepts the request', async () => {
    expect((await requestInstall()).data.requestOAuthClientInstall).toBe(
      'PENDING',
    );
    expect((await requestInstall()).data.requestOAuthClientInstall).toBe(
      'PENDING',
    );
    expect(await findRequestStatus()).toBe('PENDING');

    const { data } = await findPendingRequests();

    expect(data.pendingOAuthClientInstallRequests).toEqual([
      {
        id: expect.any(String),
        redirectUris: [REDIRECT_URI],
        applicationRegistration: {
          name: CLIENT_NAME,
          isVerified: false,
          isClaimingVerifiedClientName: true,
        },
      },
    ]);

    await reviewRequest({
      decision: 'accept',
      id: data.pendingOAuthClientInstallRequests[0].id,
    });

    expect(await findRequestStatus()).toBe('NOT_NEEDED');
    expect(
      (await findPendingRequests()).data.pendingOAuthClientInstallRequests,
    ).toEqual([]);
    expect(await findInstalledClientRole()).toBeDefined();
    await connect(APPLE_JONY_MEMBER_ACCESS_TOKEN);
  });

  it('lets a declined member ask again only after the cooldown', async () => {
    await requestInstall();

    const { data } = await findPendingRequests();
    const { id } = data.pendingOAuthClientInstallRequests[0];

    await reviewRequest({ decision: 'decline', id });

    expect((await requestInstall()).data.requestOAuthClientInstall).toBe(
      'DECLINED',
    );
    expect(
      (await findPendingRequests()).data.pendingOAuthClientInstallRequests,
    ).toEqual([]);
    expect(
      (await reviewRequest({ decision: 'accept', id })).errors[0].extensions
        .code,
    ).toBe(ErrorCode.NOT_FOUND);

    await global.testDataSource.query(
      `UPDATE core."oAuthClientInstallRequest" SET "declinedAt" = $1 WHERE id = $2`,
      [new Date(Date.now() - DECLINED_INSTALL_REQUEST_COOLDOWN_MS), id],
    );

    expect((await requestInstall()).data.requestOAuthClientInstall).toBe(
      'PENDING',
    );
    expect(
      (await findPendingRequests()).data.pendingOAuthClientInstallRequests,
    ).toHaveLength(1);
  });

  it('keeps a client registered while a member waits for an admin', async () => {
    const isRegistered = async () => {
      const rows = await global.testDataSource.query(
        `SELECT id FROM core."applicationRegistration" WHERE "oAuthClientId" = $1 AND "deletedAt" IS NULL`,
        [client.clientId],
      );

      return rows.length === 1;
    };
    const cleanupStaleRegistrations = () =>
      getAppProviderByClassName<StaleRegistrationCleanupService>(
        'StaleRegistrationCleanupService',
      ).cleanupStaleRegistrations();

    await global.testDataSource.query(
      `UPDATE core."applicationRegistration" SET "createdAt" = now() - interval '1 year' WHERE "oAuthClientId" = $1`,
      [client.clientId],
    );
    await requestInstall();
    await cleanupStaleRegistrations();

    const { data } = await findPendingRequests();

    expect(data.pendingOAuthClientInstallRequests).toHaveLength(1);
    expect(await isRegistered()).toBe(true);

    await reviewRequest({
      decision: 'decline',
      id: data.pendingOAuthClientInstallRequests[0].id,
    });
    await cleanupStaleRegistrations();

    expect(await isRegistered()).toBe(false);
  });

  it('limits the pending requests of a member', async () => {
    const clients: OAuthClient[] = [];

    while (clients.length < MAX_PENDING_INSTALL_REQUESTS_PER_MEMBER) {
      clients.push(await registerClient());
    }

    const responses = await Promise.all(
      [client, ...clients].map(({ clientId }) => requestInstall(clientId)),
    );
    const refusals = responses.flatMap(({ errors }) => errors ?? []);

    expect(refusals).toHaveLength(1);
    expect(refusals[0].extensions.userFriendlyMessage).toBe(
      'You have too many pending requests. Ask an admin to review them first.',
    );
    expect(
      (await findPendingRequests()).data.pendingOAuthClientInstallRequests,
    ).toHaveLength(MAX_PENDING_INSTALL_REQUESTS_PER_MEMBER);
  });

  it('keeps the setting and the reviews to admins', async () => {
    await requestInstall();

    const { data } = await findPendingRequests();
    const { id } = data.pendingOAuthClientInstallRequests[0];
    const token = APPLE_JONY_MEMBER_ACCESS_TOKEN;
    const { errors: updateErrors } = await updateWorkspace({
      data: { isOAuthClientInstallRestricted: false },
      token,
      expectToFail: true,
    });

    for (const errors of [
      updateErrors,
      (await findPendingRequests(token)).errors,
      (await reviewRequest({ decision: 'accept', id, token })).errors,
      (await reviewRequest({ decision: 'decline', id, token })).errors,
    ]) {
      expect(errors[0].extensions.code).toBe(ErrorCode.FORBIDDEN);
    }
    expect(await countInstalledApplications()).toBe(0);
  });
});
