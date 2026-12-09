import { type CoreApiClient } from 'twenty-client-sdk/core';

import { destroyTelegramUserLink } from 'src/logic-functions/data/destroy-telegram-user-link';
import { findTelegramUserLinks } from 'src/logic-functions/data/find-telegram-user-links';
import { flagTelegramConnectionsForReconnect } from 'src/logic-functions/utils/flag-telegram-connections-for-reconnect';
import { releaseTelegramUserClaim } from 'src/logic-functions/utils/release-telegram-user-claim';

export const disconnectTelegramUser = async ({
  client,
  telegramUserId,
}: {
  client: Pick<CoreApiClient, 'query' | 'mutation'>;
  telegramUserId: string;
}): Promise<void> => {
  const links = await findTelegramUserLinks({
    client,
    filter: { telegramUserId },
  });

  for (const link of links) {
    await destroyTelegramUserLink({ client, id: link.id });
  }

  await releaseTelegramUserClaim(telegramUserId);

  // The app cannot remove a connection, so the member is asked to reconnect; the link is gone either way.
  await flagTelegramConnectionsForReconnect(telegramUserId).catch(
    (error: unknown) => {
      console.warn('[telegram] could not flag the connection', error);
    },
  );
};
