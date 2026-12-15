import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  type JWTVerifyGetKey,
  SignJWT,
} from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';

import { GoogleChatRequestTokenInvalidError } from 'src/logic-functions/types/google-chat-request-token-invalid-error';
import { verifyGoogleChatRequestTokenOrThrow } from 'src/logic-functions/utils/verify-google-chat-request-token-or-throw';

const AUDIENCE = 'https://twenty.example/webhooks/server/registration/resolver';
const PROJECT_NUMBER = '1034227096221';
const SERVICE_AGENT_EMAIL =
  'service-1034227096221@gcp-sa-gsuiteaddons.iam.gserviceaccount.com';

describe('verifying the token of a Google Chat event', () => {
  let getKey: JWTVerifyGetKey;
  let signToken: (overrides?: {
    issuer?: string;
    audience?: string;
    email?: string;
    isEmailVerified?: boolean;
    expiresAt?: string;
  }) => Promise<string>;

  beforeAll(async () => {
    const { privateKey, publicKey } = await generateKeyPair('RS256');

    getKey = createLocalJWKSet({
      keys: [{ ...(await exportJWK(publicKey)), kid: 'key-1', alg: 'RS256' }],
    });
    signToken = ({
      issuer = 'https://accounts.google.com',
      audience = AUDIENCE,
      email = SERVICE_AGENT_EMAIL,
      isEmailVerified = true,
      expiresAt = '1h',
    } = {}) =>
      new SignJWT({ email, email_verified: isEmailVerified })
        .setProtectedHeader({ alg: 'RS256', kid: 'key-1' })
        .setIssuer(issuer)
        .setAudience(audience)
        .setIssuedAt()
        .setExpirationTime(expiresAt)
        .sign(privateKey);
  });

  const verify = (authorizationHeader: string | undefined) =>
    verifyGoogleChatRequestTokenOrThrow({
      authorizationHeader,
      audience: AUDIENCE,
      projectNumber: PROJECT_NUMBER,
      getKey,
    });

  it('accepts a token Google issued to the service agent of the project for this endpoint', async () => {
    await expect(
      verify(`Bearer ${await signToken()}`),
    ).resolves.toBeUndefined();
  });

  it.each([
    ['another endpoint', { audience: 'https://other.example/' }],
    ['another issuer', { issuer: 'https://evil.example' }],
    [
      'the service agent of another project',
      {
        email: 'service-999@gcp-sa-gsuiteaddons.iam.gserviceaccount.com',
      },
    ],
    ['an ordinary Google account', { email: 'someone@gmail.com' }],
    ['an unverified email', { isEmailVerified: false }],
    ['an expired token', { expiresAt: '-1h' }],
  ])('rejects a token for %s', async (_case, overrides) => {
    await expect(
      verify(`Bearer ${await signToken(overrides)}`),
    ).rejects.toBeInstanceOf(GoogleChatRequestTokenInvalidError);
  });

  it.each([undefined, '', 'Bearer', 'Basic abc', 'Bearer not-a-token'])(
    'rejects the header %j',
    async (authorizationHeader) => {
      await expect(verify(authorizationHeader)).rejects.toBeInstanceOf(
        GoogleChatRequestTokenInvalidError,
      );
    },
  );
});
