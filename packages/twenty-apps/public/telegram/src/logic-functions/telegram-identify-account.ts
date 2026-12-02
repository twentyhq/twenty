import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type IdentifyAccountPayload,
  type IdentifyAccountResult,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_IDENTIFY_ACCOUNT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { readTelegramLoginClaimsOrThrow } from 'src/logic-functions/utils/read-telegram-login-claims-or-throw';

type TelegramIdentifyAccountPayload = IdentifyAccountPayload & {
  idToken?: string | null;
};

export const telegramIdentifyAccountHandler = async ({
  idToken,
}: TelegramIdentifyAccountPayload): Promise<
  IdentifyAccountResult & { name?: string }
> => {
  const { telegramUserId, name, username } =
    readTelegramLoginClaimsOrThrow(idToken);
  const handle = isDefined(username) ? `@${username}` : name;

  return {
    externalAccountId: telegramUserId,
    ...(isDefined(handle) ? { handle } : {}),
    ...(isDefined(name) ? { name } : {}),
  };
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_IDENTIFY_ACCOUNT_UNIVERSAL_IDENTIFIER,
  name: 'telegram-identify-account',
  description:
    'Returns the Telegram account behind a connection, read from the claims Telegram signs at login.',
  timeoutSeconds: 10,
  handler: telegramIdentifyAccountHandler,
});
