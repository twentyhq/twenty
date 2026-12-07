import { isNonEmptyString, isNumber } from '@sniptt/guards';

import {
  TELEGRAM_LOGIN_CLIENT_ID_SERVER_VARIABLE_NAME,
  TELEGRAM_LOGIN_ISSUER,
} from 'src/constants/telegram-login';
import { type TelegramLoginClaims } from 'src/logic-functions/types/telegram-login-claims.type';

type TelegramLoginAccount = {
  telegramUserId: string;
  name: string | undefined;
  username: string | undefined;
};

const decodeClaims = (idToken: string): TelegramLoginClaims => {
  const [, encodedClaims] = idToken.split('.');

  if (!isNonEmptyString(encodedClaims)) {
    throw new Error('Telegram returned a malformed id_token');
  }

  return JSON.parse(Buffer.from(encodedClaims, 'base64url').toString('utf8'));
};

// Twenty receives the id_token straight from Telegram's token endpoint, so only its claims are checked.
export const readTelegramLoginClaimsOrThrow = (
  idToken: string | null | undefined,
): TelegramLoginAccount => {
  if (!isNonEmptyString(idToken)) {
    throw new Error('Telegram did not return an id_token');
  }

  const claims = decodeClaims(idToken);

  const clientId = process.env[TELEGRAM_LOGIN_CLIENT_ID_SERVER_VARIABLE_NAME];

  if (
    !isNonEmptyString(clientId) ||
    claims.iss !== TELEGRAM_LOGIN_ISSUER ||
    claims.aud !== clientId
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
