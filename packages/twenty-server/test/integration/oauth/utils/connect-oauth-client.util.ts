import crypto from 'crypto';

import request from 'supertest';
import { authorizeApp } from 'test/integration/graphql/suites/user-session/utils/authorize-app.util';
import { base64UrlEncode } from 'twenty-shared/utils';

const REDIRECT_URI = 'https://example.com/callback';

const getBaseUrl = () => `http://localhost:${APP_PORT}`;

export const registerOAuthClient = async (
  clientName: string,
): Promise<{ clientId: string; applicationUniversalIdentifier: string }> => {
  const { body } = await request(getBaseUrl())
    .post('/oauth/register')
    .send({ client_name: clientName, redirect_uris: [REDIRECT_URI] })
    .expect(201);

  const [{ universalIdentifier }] = await global.testDataSource.query(
    `SELECT "universalIdentifier" FROM core."applicationRegistration" WHERE "oAuthClientId" = $1`,
    [body.client_id],
  );

  return {
    clientId: body.client_id,
    applicationUniversalIdentifier: universalIdentifier,
  };
};

export const connectOAuthClient = async ({
  clientId,
  token,
}: {
  clientId: string;
  token: string;
}): Promise<string> => {
  const codeVerifier = crypto.randomBytes(32).toString('hex');
  const { data } = await authorizeApp({
    input: {
      clientId,
      redirectUrl: REDIRECT_URI,
      codeChallenge: base64UrlEncode(
        crypto.createHash('sha256').update(codeVerifier).digest(),
      ),
    },
    token,
  });

  const { body } = await request(getBaseUrl())
    .post('/oauth/token')
    .send({
      grant_type: 'authorization_code',
      code: new URL(data.authorizeApp.redirectUrl).searchParams.get('code'),
      client_id: clientId,
      code_verifier: codeVerifier,
      redirect_uri: REDIRECT_URI,
    })
    .expect(200);

  return body.access_token;
};
