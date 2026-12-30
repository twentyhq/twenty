import crypto from 'crypto';

import bcrypt from 'bcrypt';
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

export const requestOAuthAuthorizationCodeGrant = async ({
  clientId,
  token,
}: {
  clientId: string;
  token: string;
}) => {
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

  return {
    grant_type: 'authorization_code',
    code: new URL(data.authorizeApp.redirectUrl).searchParams.get('code'),
    client_id: clientId,
    code_verifier: codeVerifier,
    redirect_uri: REDIRECT_URI,
  };
};

export const connectOAuthClient = async ({
  clientId,
  token,
}: {
  clientId: string;
  token: string;
}): Promise<string> => {
  const { body } = await request(getBaseUrl())
    .post('/oauth/token')
    .send(await requestOAuthAuthorizationCodeGrant({ clientId, token }))
    .expect(200);

  return body.access_token;
};

// Clients that register themselves have no secret, but one an admin registers does
export const connectOAuthClientWithoutMember = async (
  clientId: string,
): Promise<string> => {
  const clientSecret = crypto.randomBytes(32).toString('hex');

  await global.testDataSource.query(
    `UPDATE core."applicationRegistration" SET "oAuthClientSecretHash" = $1 WHERE "oAuthClientId" = $2`,
    [await bcrypt.hash(clientSecret, 10), clientId],
  );

  const { body } = await request(getBaseUrl())
    .post('/oauth/token')
    .send({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    })
    .expect(200);

  await global.testDataSource.query(
    `UPDATE core."applicationRegistration" SET "oAuthClientSecretHash" = NULL WHERE "oAuthClientId" = $1`,
    [clientId],
  );

  return body.access_token;
};
