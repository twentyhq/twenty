import { isNonEmptyString } from '@sniptt/guards';
import { importPKCS8, SignJWT } from 'jose';

import { GOOGLE_CHAT_API_REQUEST_TIMEOUT_MS } from 'src/logic-functions/constants/google-chat-api-request-timeout-ms';
import { GOOGLE_CHAT_API_SCOPE } from 'src/logic-functions/constants/google-chat-api-scope';
import { GOOGLE_OAUTH_TOKEN_URL } from 'src/logic-functions/constants/google-oauth-token-url';
import { GoogleChatApiError } from 'src/logic-functions/types/google-chat-api-error';
import { type GoogleChatCredentials } from 'src/logic-functions/types/google-chat-credentials.type';

const OPERATION = 'token request';

export const getGoogleChatAccessTokenOrThrow = async (
  credentials: GoogleChatCredentials,
): Promise<string> => {
  const privateKey = await importPKCS8(
    credentials.serviceAccountPrivateKey,
    'RS256',
  ).catch(() => {
    throw new GoogleChatApiError({
      operation: OPERATION,
      description: 'the service account private key could not be read',
    });
  });

  const assertion = await new SignJWT({ scope: GOOGLE_CHAT_API_SCOPE })
    .setProtectedHeader({
      alg: 'RS256',
      typ: 'JWT',
      ...(isNonEmptyString(credentials.serviceAccountPrivateKeyId)
        ? { kid: credentials.serviceAccountPrivateKeyId }
        : {}),
    })
    .setIssuer(credentials.serviceAccountEmail)
    .setAudience(GOOGLE_OAUTH_TOKEN_URL)
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(privateKey);

  const response = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
    signal: AbortSignal.timeout(GOOGLE_CHAT_API_REQUEST_TIMEOUT_MS),
  }).catch(() => {
    throw new GoogleChatApiError({
      operation: OPERATION,
      description: 'the request did not reach Google',
    });
  });

  const body:
    | { access_token?: string; error?: string; error_description?: string }
    | undefined = await response.json().catch(() => undefined);

  if (!response.ok || !isNonEmptyString(body?.access_token)) {
    throw new GoogleChatApiError({
      operation: OPERATION,
      errorCode: response.status,
      description:
        [body?.error, body?.error_description]
          .filter(isNonEmptyString)
          .join(': ') || `HTTP ${response.status}`,
    });
  }

  return body.access_token;
};
