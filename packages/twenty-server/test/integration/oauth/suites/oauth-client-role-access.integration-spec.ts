import crypto from 'crypto';

import gql from 'graphql-tag';
import request from 'supertest';
import { authorizeApp } from 'test/integration/graphql/suites/user-session/utils/authorize-app.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { saveRole } from 'test/integration/metadata/suites/role/utils/save-role.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { clearOAuthRateLimits } from 'test/integration/oauth/utils/clear-oauth-rate-limits.util';
import { base64UrlEncode } from 'twenty-shared/utils';

import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const REDIRECT_URI = 'https://example.com/callback';
const ROLE_ID = crypto.randomUUID();

describe('Role access to an OAuth client', () => {
  const baseUrl = `http://localhost:${APP_PORT}`;

  let clientId: string;
  let applicationUniversalIdentifier: string;
  let memberRoleId: string;

  const saveMemberRole = async ({
    canAccessAllApplications,
    canAccessClient,
  }: {
    canAccessAllApplications: boolean;
    canAccessClient?: boolean;
  }) =>
    saveRole({
      expectToFail: false,
      input: {
        universalIdentifier: ROLE_ID,
        label: 'OAuth client access',
        canBeAssignedToUsers: true,
        recordsPermissions: { canReadAllRecords: true, objects: [] },
        canAccessAllApplications,
        applicationPermissions:
          canAccessClient === undefined
            ? []
            : [
                {
                  applicationUniversalIdentifier,
                  canAccessApplication: canAccessClient,
                },
              ],
      },
    });

  const authorize = async ({
    expectToFail = false,
  }: { expectToFail?: boolean } = {}) => {
    const codeVerifier = crypto.randomBytes(32).toString('hex');
    const { data, errors } = await authorizeApp({
      input: {
        clientId,
        redirectUrl: REDIRECT_URI,
        codeChallenge: base64UrlEncode(
          crypto.createHash('sha256').update(codeVerifier).digest(),
        ),
      },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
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

  const postToken = (body: Record<string, unknown>) =>
    request(baseUrl)
      .post('/oauth/token')
      .send({ client_id: clientId, ...body });

  const exchange = ({
    code,
    codeVerifier,
  }: {
    code: string | null;
    codeVerifier: string;
  }) =>
    postToken({
      grant_type: 'authorization_code',
      code,
      code_verifier: codeVerifier,
      redirect_uri: REDIRECT_URI,
    });

  const connect = async () => {
    const { body } = await exchange(await authorize()).expect(200);

    return {
      accessToken: body.access_token as string,
      refreshToken: body.refresh_token as string,
    };
  };

  const isAccepted = async (accessToken: string) => {
    const { body } = await makeMetadataApiRequest(
      {
        query: gql`
          query CurrentWorkspace {
            currentWorkspace {
              id
            }
          }
        `,
      },
      accessToken,
    );

    return body.errors === undefined;
  };

  const isActive = async (token: string) => {
    const { body } = await request(baseUrl)
      .post('/oauth/introspect')
      .send({ token, client_id: clientId })
      .expect(200);

    return body.active;
  };

  beforeAll(async () => {
    memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;

    await clearOAuthRateLimits();

    const { body } = await request(baseUrl)
      .post('/oauth/register')
      .send({
        client_name: 'Role access client',
        redirect_uris: [REDIRECT_URI],
      })
      .expect(201);

    clientId = body.client_id;

    const [registration] = await global.testDataSource.query(
      `SELECT "universalIdentifier" FROM core."applicationRegistration" WHERE "oAuthClientId" = $1`,
      [clientId],
    );

    applicationUniversalIdentifier = registration.universalIdentifier;

    await saveMemberRole({ canAccessAllApplications: true });
    await updateWorkspaceMemberRole({
      input: {
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        roleId: ROLE_ID,
      },
    });
  });

  beforeEach(async () => {
    await clearOAuthRateLimits();
    await saveMemberRole({ canAccessAllApplications: true });
  });

  afterAll(async () => {
    await updateWorkspaceMemberRole({
      input: {
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        roleId: memberRoleId,
      },
    });
    await deleteOneRole({
      expectToFail: false,
      input: { idToDelete: ROLE_ID },
    });
    await global.testDataSource.query(
      `DELETE FROM core."appToken" WHERE context->>'clientId' = $1`,
      [clientId],
    );
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier,
    });
  });

  it('cuts a connected client off as soon as the role loses all apps, and restores it with them', async () => {
    const { accessToken, refreshToken } = await connect();

    expect(await isAccepted(accessToken)).toBe(true);
    expect(await isActive(accessToken)).toBe(true);
    expect(await isActive(refreshToken)).toBe(true);

    await saveMemberRole({ canAccessAllApplications: false });

    expect(await isAccepted(accessToken)).toBe(false);
    expect(await isActive(accessToken)).toBe(false);
    expect(await isActive(refreshToken)).toBe(false);

    const refused = await postToken({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });

    expect(refused.status).toBe(400);
    expect(refused.body.error).toBe('invalid_grant');

    await saveMemberRole({ canAccessAllApplications: true });

    expect(await isAccepted(accessToken)).toBe(true);
    await postToken({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }).expect(200);
  });

  it('refuses the consent of a member whose role blocks the client', async () => {
    await connect();
    await saveMemberRole({
      canAccessAllApplications: true,
      canAccessClient: false,
    });

    const { code, errors } = await authorize({ expectToFail: true });

    expect(code).toBeNull();
    expect(errors[0].extensions.userFriendlyMessage).toBe(
      'Your role does not give access to Role access client. Ask an admin to allow it.',
    );
  });

  it('accepts a client the role allows on its own', async () => {
    await connect();
    await saveMemberRole({
      canAccessAllApplications: false,
      canAccessClient: true,
    });

    const { accessToken } = await connect();

    expect(await isAccepted(accessToken)).toBe(true);
  });

  it('refuses a code issued before the role lost access', async () => {
    const authorization = await authorize();

    await saveMemberRole({ canAccessAllApplications: false });

    const { status, body } = await exchange(authorization);

    expect(status).toBe(400);
    expect(body.error).toBe('invalid_grant');
  });
});
