import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction } from 'twenty-sdk/define';
import { listConnections } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_USER_CONNECTION_PROVIDER_NAME } from 'src/constants/telegram-user-connection-provider-name';
import { TELEGRAM_ON_DISCONNECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { destroyTelegramUserLink } from 'src/logic-functions/data/destroy-telegram-user-link';
import { findTelegramUserLinks } from 'src/logic-functions/data/find-telegram-user-links';
import { type TelegramConnectionHookPayload } from 'src/logic-functions/types/telegram-connection-hook-payload.type';
import { releaseTelegramUserClaim } from 'src/logic-functions/utils/release-telegram-user-claim';

export const telegramOnDisconnectHandler = async ({
  connectedAccountId,
}: TelegramConnectionHookPayload): Promise<{ success: true }> => {
  // getConnection throws for a connection flagged as failed, and those get removed too.
  const connections = await listConnections({
    providerName: TELEGRAM_USER_CONNECTION_PROVIDER_NAME,
  });
  const connection = connections.find(({ id }) => id === connectedAccountId);
  const telegramUserId = connection?.externalAccountId;

  if (!isDefined(connection) || !isNonEmptyString(telegramUserId)) {
    return { success: true };
  }

  const isAccountStillConnectedByMember = connections.some(
    (otherConnection) =>
      otherConnection.id !== connection.id &&
      otherConnection.externalAccountId === telegramUserId &&
      otherConnection.workspaceMemberId === connection.workspaceMemberId,
  );

  if (isAccountStillConnectedByMember) {
    return { success: true };
  }

  const client = new CoreApiClient({ runAs: 'application' });
  const links = await findTelegramUserLinks({
    client,
    filter: { telegramUserId },
  });
  // A connection refused because another member holds the account must not remove that member's link.
  const ownLinks = links.filter(
    (link) => link.workspaceMemberId === connection.workspaceMemberId,
  );

  for (const link of ownLinks) {
    await destroyTelegramUserLink({ client, id: link.id });
  }

  if (ownLinks.length === links.length) {
    await releaseTelegramUserClaim(telegramUserId);
  }

  return { success: true };
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_ON_DISCONNECT_UNIVERSAL_IDENTIFIER,
  name: 'telegram-on-disconnect',
  description:
    'Removes the link between a Telegram account and its workspace member when the connection is removed.',
  timeoutSeconds: 30,
  handler: telegramOnDisconnectHandler,
});
