import { isNonEmptyString, isNumber, isObject } from '@sniptt/guards';

import { TELEGRAM_LOGIN_CLIENT_ID_SERVER_VARIABLE_NAME } from 'src/constants/telegram-login-client-id-server-variable-name';
import { TELEGRAM_LOGIN_ISSUER } from 'src/constants/telegram-login-issuer';
import { type TelegramLoginClaims } from 'src/logic-functions/types/telegram-login-claims.type';

type TelegramLoginAccount = {
  telegramUserId: string;
  name: string | undefined;
  username: string | undefined;
};

const decodeClaimsOrThrow = (idToken: string): TelegramLoginClaims => {
  const [, encodedClaims] = idToken.split('.');

  if (!isNonEmptyString(encodedClaims)) {
    throw new Error('Telegram returned a malformed id_token');
  }

  const claims: unknown = JSON.parse(
    Buffer.from(encodedClaims, 'base64url').toString('utf8'),
  );

  if (!isObject(claims)) {
    throw new Error('Telegram returned a malformed id_token');
  }

  return claims;
};

// OpenID Connect allows aud to be a list, and Telegram documents its client id as a number.
const isAudienceClientId = ({
  audience,
  clientId,
}: {
  audience: unknown;
  clientId: string;
}): boolean =>
  (Array.isArray(audience) ? audience : [audience]).some(
    (audienceEntry) =>
      (isNonEmptyString(audienceEntry) || isNumber(audienceEntry)) &&
      String(audienceEntry) === clientId,
  );

// Twenty receives the id_token straight from Telegram's token endpoint, so only its claims are checked.
export const readTelegramLoginClaimsOrThrow = (
  idToken: string | undefined,
): TelegramLoginAccount => {
  if (!isNonEmptyString(idToken)) {
    throw new Error('Telegram did not return an id_token');
  }

  const clientId = process.env[TELEGRAM_LOGIN_CLIENT_ID_SERVER_VARIABLE_NAME];

  if (!isNonEmptyString(clientId)) {
    throw new Error(
      `${TELEGRAM_LOGIN_CLIENT_ID_SERVER_VARIABLE_NAME} is not set on the server`,
    );
  }

  const claims = decodeClaimsOrThrow(idToken);

  if (
    claims.iss !== TELEGRAM_LOGIN_ISSUER ||
    !isAudienceClientId({ audience: claims.aud, clientId })
  ) {
    throw new Error('The Telegram id_token was not issued for this bot');
  }

  if (!isNumber(claims.id)) {
    throw new Error('Telegram did not return the id of the connected account');
  }

  return {
    telegramUserId: String(claims.id),
    name: isNonEmptyString(claims.name) ? claims.name : undefined,
    username: isNonEmptyString(claims.preferred_username)
      ? claims.preferred_username
      : undefined,
  };
};
