import { isNonEmptyString, isNumber, isObject, isString } from '@sniptt/guards';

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
  const claims: unknown = isNonEmptyString(encodedClaims)
    ? JSON.parse(Buffer.from(encodedClaims, 'base64url').toString('utf8'))
    : undefined;

  if (!isObject(claims)) {
    throw new Error('Telegram returned a malformed id_token');
  }

  return claims;
};

const isAudienceClientId = ({
  audience,
  clientId,
}: {
  audience: unknown;
  clientId: string;
}): boolean =>
  (Array.isArray(audience) ? audience : [audience]).some(
    (audienceEntry) =>
      (isString(audienceEntry) || isNumber(audienceEntry)) &&
      String(audienceEntry) === clientId,
  );

const readTelegramUserId = (id: unknown): string | undefined => {
  const telegramUserId = isNumber(id) ? String(id) : id;

  return isString(telegramUserId) && /^\d+$/.test(telegramUserId)
    ? telegramUserId
    : undefined;
};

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

  const telegramUserId = readTelegramUserId(claims.id);

  if (!isNonEmptyString(telegramUserId)) {
    throw new Error('Telegram did not return the id of the connected account');
  }

  return {
    telegramUserId,
    name: isNonEmptyString(claims.name) ? claims.name : undefined,
    username: isNonEmptyString(claims.preferred_username)
      ? claims.preferred_username
      : undefined,
  };
};
