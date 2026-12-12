import crypto from 'crypto';

import request from 'supertest';
import { authorizeApp } from 'test/integration/graphql/suites/user-session/utils/authorize-app.util';
import { clearOAuthRateLimits } from 'test/integration/oauth/utils/clear-oauth-rate-limits.util';
import { base64UrlEncode } from 'twenty-shared/utils';

import { AppTokenType } from 'src/engine/core-modules/app-token/app-token.entity';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';

const REDIRECT_URI = 'https://example.com/callback';

describe('OAuth consent to a code-bearing application not installed in the workspace', () => {
  const baseUrl = `http://localhost:${APP_PORT}`;

  let clientId: string;
  let applicationUniversalIdentifier: string;

  const codeVerifier = crypto.randomBytes(32).toString('hex');
  const codeChallenge = base64UrlEncode(
    crypto.createHash('sha256').update(codeVerifier).digest(),
  );

  const countInstalledApplications = async (): Promise<number> => {
    const [{ count }] = await global.testDataSource.query(
      `SELECT COUNT(*)::int AS count FROM core."application"
       WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [applicationUniversalIdentifier, SEED_APPLE_WORKSPACE_ID],
    );

    return count;
  };

  beforeAll(async () => {
    await clearOAuthRateLimits();

    const registrationResponse = await request(baseUrl)
      .post('/oauth/register')
      .send({
        client_name: 'Code-bearing application consent',
        redirect_uris: [REDIRECT_URI],
      })
      .expect(201);

    clientId = registrationResponse.body.client_id;

    const [updatedRegistrations] = await global.testDataSource.query(
      `UPDATE core."applicationRegistration" SET "sourceType" = $1
       WHERE "oAuthClientId" = $2
       RETURNING "universalIdentifier"`,
      [ApplicationRegistrationSourceType.TARBALL, clientId],
    );

    applicationUniversalIdentifier =
      updatedRegistrations[0].universalIdentifier;
  });

  afterAll(async () => {
    await global.testDataSource.query(
      `DELETE FROM core."appToken" WHERE context->>'clientId' = $1`,
      [clientId],
    );

    await global.testDataSource.query(
      `DELETE FROM core."application" WHERE "universalIdentifier" = $1`,
      [applicationUniversalIdentifier],
    );

    await global.testDataSource.query(
      `DELETE FROM core."applicationRegistration" WHERE "universalIdentifier" = $1`,
      [applicationUniversalIdentifier],
    );
  });

  it('should refuse consent from a member without the Applications permission', async () => {
    const { data, errors } = await authorizeApp({
      input: { clientId, redirectUrl: REDIRECT_URI, codeChallenge },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      expectToFail: true,
    });

    expect(data?.authorizeApp).toBeFalsy();
    expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.FORBIDDEN);
  });

  it('should let a member with the Applications permission consent', async () => {
    const { data, errors } = await authorizeApp({
      input: { clientId, redirectUrl: REDIRECT_URI, codeChallenge },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(errors).toBeUndefined();
    expect(data.authorizeApp.redirectUrl).toContain('code=');
  });

  it('should not install the application when a member without the Applications permission redeems a code', async () => {
    const code = crypto.randomBytes(42).toString('hex');

    await global.testDataSource.query(
      `INSERT INTO core."appToken"
        (value, type, "userId", "workspaceId", "expiresAt", context)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        crypto.createHash('sha256').update(code).digest('hex'),
        AppTokenType.AuthorizationCode,
        USER_DATA_SEED_IDS.JONY,
        SEED_APPLE_WORKSPACE_ID,
        new Date(Date.now() + 5 * 60 * 1000),
        JSON.stringify({ redirectUri: REDIRECT_URI, clientId, codeChallenge }),
      ],
    );

    const tokenResponse = await request(baseUrl)
      .post('/oauth/token')
      .send({
        grant_type: 'authorization_code',
        code,
        client_id: clientId,
        code_verifier: codeVerifier,
        redirect_uri: REDIRECT_URI,
      })
      .expect(400);

    expect(tokenResponse.body.error).toBe('invalid_grant');
    expect(await countInstalledApplications()).toBe(0);
  });
});
