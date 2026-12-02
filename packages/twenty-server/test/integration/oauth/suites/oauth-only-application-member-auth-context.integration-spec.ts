import crypto from 'crypto';

import request from 'supertest';
import { revokeApplicationAuthorization } from 'test/integration/graphql/suites/user-session/utils/revoke-application-authorization.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { clearOAuthRateLimits } from 'test/integration/oauth/utils/clear-oauth-rate-limits.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { base64UrlEncode } from 'twenty-shared/utils';

import { AppTokenType } from 'src/engine/core-modules/app-token/app-token.entity';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { AuthExceptionCode } from 'src/engine/core-modules/auth/auth.exception';
import { type UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';

const REDIRECT_URI = 'https://example.com/callback';

const LOST_ACCESS_ERROR = {
  code: AuthExceptionCode.UNAUTHENTICATED,
  message: 'Application no longer has access',
};

describe('Member auth context rebuilt for an OAuth-only application', () => {
  const baseUrl = `http://localhost:${APP_PORT}`;

  let applicationUniversalIdentifier: string;
  let authorizationCodeTokenId: string;
  let applicationId: string;
  let applicationAuthorizationId: string;

  const resolveMemberAuthContext = (userWorkspaceId: string) =>
    getAppProviderByClassName<UserWorkspaceAuthContextService>(
      'UserWorkspaceAuthContextService',
    ).resolve({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      userWorkspaceId,
      applicationId,
    });

  beforeAll(async () => {
    await clearOAuthRateLimits();

    const registrationResponse = await request(baseUrl)
      .post('/oauth/register')
      .send({
        client_name: 'OAuth-only member auth context',
        redirect_uris: [REDIRECT_URI],
      })
      .expect(201);
    const clientId: string = registrationResponse.body.client_id;

    const [registration] = await global.testDataSource.query(
      `SELECT "universalIdentifier" FROM core."applicationRegistration" WHERE "oAuthClientId" = $1`,
      [clientId],
    );

    applicationUniversalIdentifier = registration.universalIdentifier;

    const code = crypto.randomBytes(42).toString('hex');
    const codeVerifier = crypto.randomBytes(32).toString('hex');

    const [authorizationCodeToken] = await global.testDataSource.query(
      `INSERT INTO core."appToken" (value, type, "userId", "workspaceId", "expiresAt", context)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [
        crypto.createHash('sha256').update(code).digest('hex'),
        AppTokenType.AuthorizationCode,
        USER_DATA_SEED_IDS.JANE,
        SEED_APPLE_WORKSPACE_ID,
        new Date(Date.now() + 5 * 60 * 1000),
        JSON.stringify({
          redirectUri: REDIRECT_URI,
          clientId,
          codeChallenge: base64UrlEncode(
            crypto.createHash('sha256').update(codeVerifier).digest(),
          ),
        }),
      ],
    );

    authorizationCodeTokenId = authorizationCodeToken.id;

    await request(baseUrl)
      .post('/oauth/token')
      .send({
        grant_type: 'authorization_code',
        code,
        client_id: clientId,
        code_verifier: codeVerifier,
        redirect_uri: REDIRECT_URI,
      })
      .expect(200);

    const [authorization] = await global.testDataSource.query(
      `SELECT id, "applicationId" FROM core."applicationAuthorization"
       WHERE "userId" = $1
         AND "applicationId" = (
           SELECT id FROM core."application"
           WHERE "universalIdentifier" = $2 AND "workspaceId" = $3
         )`,
      [
        USER_DATA_SEED_IDS.JANE,
        applicationUniversalIdentifier,
        SEED_APPLE_WORKSPACE_ID,
      ],
    );

    applicationId = authorization.applicationId;
    applicationAuthorizationId = authorization.id;
  });

  afterAll(async () => {
    await global.testDataSource.query(
      `DELETE FROM core."appToken" WHERE id = $1`,
      [authorizationCodeTokenId],
    );

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier,
    });
  });

  it('should rebuild the context of a member who authorized the application', async () => {
    const authContext = await resolveMemberAuthContext(
      USER_WORKSPACE_DATA_SEED_IDS.JANE,
    );

    expect(authContext.application).toMatchObject({
      id: applicationId,
      sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
    });
  });

  it('should refuse a member who never authorized the application', async () => {
    await expect(
      resolveMemberAuthContext(USER_WORKSPACE_DATA_SEED_IDS.TIM),
    ).rejects.toMatchObject(LOST_ACCESS_ERROR);
  });

  it('should refuse the member once they revoke the application', async () => {
    const { errors } = await revokeApplicationAuthorization({
      input: { applicationAuthorizationId },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(errors).toBeUndefined();

    await expect(
      resolveMemberAuthContext(USER_WORKSPACE_DATA_SEED_IDS.JANE),
    ).rejects.toMatchObject(LOST_ACCESS_ERROR);
  });
});
