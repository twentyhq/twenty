import gql from 'graphql-tag';
import request from 'supertest';
import { authorizeApp } from 'test/integration/graphql/suites/user-session/utils/authorize-app.util';
import { clearOAuthRateLimits } from 'test/integration/oauth/utils/clear-oauth-rate-limits.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

const REDIRECT_URI = 'https://example.com/oauth-only-callback';

const createRegistration = async (isOAuthOnly: boolean) => {
  const response = await makeMetadataApiRequest(
    {
      query: gql`
        mutation CreateApplicationRegistration(
          $input: CreateApplicationRegistrationInput!
        ) {
          createApplicationRegistration(input: $input) {
            clientSecret
            applicationRegistration {
              oAuthClientId
              universalIdentifier
            }
          }
        }
      `,
      variables: {
        input: {
          name: 'Confidential OAuth-only client',
          oAuthRedirectUris: [REDIRECT_URI],
          oAuthScopes: ['api', 'profile'],
          isOAuthOnly,
        },
      },
    },
    APPLE_JANE_ADMIN_ACCESS_TOKEN,
  );

  expect(response.body.errors).toBeUndefined();

  const { clientSecret, applicationRegistration } =
    response.body.data.createApplicationRegistration;

  return {
    clientId: applicationRegistration.oAuthClientId as string,
    clientSecret: clientSecret as string,
    universalIdentifier: applicationRegistration.universalIdentifier as string,
  };
};

describe('Confidential OAuth-only client created from a workspace', () => {
  const baseUrl = `http://localhost:${APP_PORT}`;
  const universalIdentifiers: string[] = [];

  beforeAll(async () => {
    await clearOAuthRateLimits();
  });

  afterAll(async () => {
    await global.testDataSource.query(
      `DELETE FROM core."application" WHERE "universalIdentifier" = ANY($1)`,
      [universalIdentifiers],
    );

    await global.testDataSource.query(
      `DELETE FROM core."applicationRegistration" WHERE "universalIdentifier" = ANY($1)`,
      [universalIdentifiers],
    );
  });

  it('should sign a member in with the client secret and no PKCE', async () => {
    const { clientId, clientSecret, universalIdentifier } =
      await createRegistration(true);

    universalIdentifiers.push(universalIdentifier);

    const { data } = await authorizeApp({
      input: { clientId, redirectUrl: REDIRECT_URI },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      expectToFail: false,
    });

    const code = new URL(data.authorizeApp.redirectUrl).searchParams.get(
      'code',
    );

    const tokenResponse = await request(baseUrl)
      .post('/oauth/token')
      .send({
        grant_type: 'authorization_code',
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: REDIRECT_URI,
      })
      .expect(200);

    expect(tokenResponse.body.access_token).toEqual(expect.any(String));
    expect(tokenResponse.body.refresh_token).toEqual(expect.any(String));
  });

  it('should refuse consent when the client is not OAuth-only and not installed', async () => {
    const { clientId, universalIdentifier } = await createRegistration(false);

    universalIdentifiers.push(universalIdentifier);

    const { errors } = await authorizeApp({
      input: { clientId, redirectUrl: REDIRECT_URI },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      expectToFail: true,
    });

    expect(errors).toBeDefined();
  });
});
