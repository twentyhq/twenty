import { isNonEmptyString } from '@sniptt/guards';
import {
  createRemoteJWKSet,
  errors,
  jwtVerify,
  type JWTVerifyGetKey,
} from 'jose';

import { GOOGLE_CHAT_TOKEN_CLOCK_TOLERANCE_SECONDS } from 'src/logic-functions/constants/google-chat-token-clock-tolerance-seconds';
import { GOOGLE_ID_TOKEN_ISSUER } from 'src/logic-functions/constants/google-id-token-issuer';
import { GOOGLE_ID_TOKEN_KEYS_URL } from 'src/logic-functions/constants/google-id-token-keys-url';
import { GoogleChatRequestTokenInvalidError } from 'src/logic-functions/types/google-chat-request-token-invalid-error';
import { buildGoogleChatRequestTokenEmail } from 'src/logic-functions/utils/build-google-chat-request-token-email';

const googleIdTokenKeys = createRemoteJWKSet(new URL(GOOGLE_ID_TOKEN_KEYS_URL));

const extractBearerToken = (
  authorizationHeader: string | undefined,
): string | undefined => {
  if (!isNonEmptyString(authorizationHeader)) {
    return undefined;
  }

  const [scheme, token, ...extraParts] = authorizationHeader
    .trim()
    .split(/\s+/);

  if (scheme?.toLowerCase() !== 'bearer' || extraParts.length > 0) {
    return undefined;
  }

  return isNonEmptyString(token) ? token : undefined;
};

export const verifyGoogleChatRequestTokenOrThrow = async ({
  authorizationHeader,
  audience,
  projectNumber,
  getKey = googleIdTokenKeys,
}: {
  authorizationHeader: string | undefined;
  audience: string;
  projectNumber: string;
  getKey?: JWTVerifyGetKey;
}): Promise<void> => {
  const token = extractBearerToken(authorizationHeader);

  if (!isNonEmptyString(token)) {
    throw new GoogleChatRequestTokenInvalidError({
      message:
        'Missing or malformed Authorization header on the Google Chat event',
    });
  }

  const { payload } = await jwtVerify(token, getKey, {
    issuer: GOOGLE_ID_TOKEN_ISSUER,
    audience,
    algorithms: ['RS256'],
    clockTolerance: GOOGLE_CHAT_TOKEN_CLOCK_TOLERANCE_SECONDS,
  }).catch((error: unknown) => {
    if (error instanceof errors.JOSEError) {
      throw new GoogleChatRequestTokenInvalidError({ message: error.message });
    }

    throw error;
  });

  // Any Google account can get a token from this issuer, so the token must name this app's own service agent
  if (
    payload.email !== buildGoogleChatRequestTokenEmail(projectNumber) ||
    payload.email_verified !== true
  ) {
    throw new GoogleChatRequestTokenInvalidError({
      message:
        'Google Chat event token was not issued to the service agent of this project',
    });
  }
};
