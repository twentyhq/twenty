import { CoreApiClient } from 'twenty-client-sdk/core';
import { type AppConnection } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { destroyTelegramUserLink } from 'src/logic-functions/data/destroy-telegram-user-link';
import { findTelegramUserLinks } from 'src/logic-functions/data/find-telegram-user-links';
import { getConnectionTelegramUserId } from 'src/logic-functions/utils/get-connection-telegram-user-id.util';
import { releaseTelegramUserClaim } from 'src/logic-functions/utils/release-telegram-user-claim';

type TelegramConnection = Pick<
  AppConnection,
  'id' | 'externalAccountId' | 'workspaceMemberId'
>;

export const unlinkTelegramBotUser = async ({
  connection,
  otherConnections,
}: {
  connection: TelegramConnection;
  otherConnections: TelegramConnection[];
}): Promise<void> => {
  const telegramUserId = await getConnectionTelegramUserId({
    connectedAccountId: connection.id,
    externalAccountId: connection.externalAccountId,
  });

  if (!isDefined(telegramUserId)) {
    return;
  }

  for (const otherConnection of otherConnections) {
    const isAccountStillConnectedByMember =
      otherConnection.workspaceMemberId === connection.workspaceMemberId &&
      (await getConnectionTelegramUserId({
        connectedAccountId: otherConnection.id,
        externalAccountId: otherConnection.externalAccountId,
      })) === telegramUserId;

    if (isAccountStillConnectedByMember) {
      return;
    }
  }

  const client = new CoreApiClient({ runAs: 'application' });
  const links = await findTelegramUserLinks({
    client,
    filter: { telegramUserId },
  });
  // A connection refused because another member holds the account must not remove that member's link
  const ownLinks = links.filter(
    (link) => link.workspaceMemberId === connection.workspaceMemberId,
  );

  for (const link of ownLinks) {
    await destroyTelegramUserLink({ client, id: link.id });
  }

  if (ownLinks.length === links.length) {
    await releaseTelegramUserClaim(telegramUserId);
  }
};
