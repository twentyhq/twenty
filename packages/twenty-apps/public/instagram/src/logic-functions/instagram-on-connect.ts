import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  createMessageChannel,
  getConnection,
  kv,
  listMessageChannels,
  updateMessageChannel,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_CONNECT_HISTORY_IMPORT_DELAY_MILLISECONDS } from 'src/constants/instagram-history-import.constant';
import {
  INSTAGRAM_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  INSTAGRAM_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  PERSON_INSTAGRAM_PROFILE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { type InstagramConnectionHookPayload } from 'src/logic-functions/types/instagram-connection-hook-payload.type';
import { getInstagramUnipileAccountLinkedAt } from 'src/logic-functions/utils/instagram-unipile-account-linked-at-kv.util';
import { getInstagramChannelIdentityOrThrow } from 'src/logic-functions/utils/get-instagram-channel-identity-or-throw.util';
import { getInstagramSettings } from 'src/logic-functions/utils/get-instagram-settings.util';
import { restartInstagramHistoryImport } from 'src/logic-functions/utils/restart-instagram-history-import.util';
import { storeInstagramDefaultImportPolicy } from 'src/logic-functions/utils/store-instagram-default-import-policy.util';
import { getUnipileAccountClaimKey } from 'src/unipile/utils/get-unipile-account-claim-key.util';

export const instagramOnConnectHandler = async ({
  connectedAccountId,
}: InstagramConnectionHookPayload): Promise<{
  messageChannelId: string | null;
}> => {
  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;

  if (!isNonEmptyString(unipileAccountId)) {
    throw new Error(
      `Instagram connection ${connectedAccountId} has no Unipile account`,
    );
  }

  // A disconnect clears this record, so a retry queued before it does not resume the archived connection
  const linkedAt = await getInstagramUnipileAccountLinkedAt(unipileAccountId);

  if (!isNonEmptyString(linkedAt)) {
    return { messageChannelId: null };
  }

  const [existingChannel] = await listMessageChannels({ connectedAccountId });

  const channel =
    existingChannel ??
    (await createMessageChannel({
      connectedAccountId,
      ...(await getInstagramChannelIdentityOrThrow(unipileAccountId)),
      visibility: 'METADATA',
      participantHandleFieldUniversalIdentifier:
        PERSON_INSTAGRAM_PROFILE_FIELD_UNIVERSAL_IDENTIFIER,
      messagingProvider: {
        universalIdentifier: INSTAGRAM_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
      },
    }));

  if (!isDefined(existingChannel)) {
    await storeInstagramDefaultImportPolicy(connectedAccountId);
  }

  // Disconnecting keeps the channel with sync disabled, so connecting the account again turns it back on
  if (isDefined(existingChannel) && !existingChannel.isSyncEnabled) {
    await updateMessageChannel({ id: existingChannel.id, isSyncEnabled: true });
  }

  await kv.set(getUnipileAccountClaimKey(unipileAccountId), undefined, {
    scope: 'SERVER',
  });

  await restartInstagramHistoryImport({
    connectedAccountId,
    settings: await getInstagramSettings(connectedAccountId),
    delayMs: INSTAGRAM_CONNECT_HISTORY_IMPORT_DELAY_MILLISECONDS,
  });

  return { messageChannelId: channel.id };
};

export default defineLogicFunction({
  universalIdentifier: INSTAGRAM_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  name: 'instagram-on-connect',
  description:
    'Creates the message channel of an Instagram connection and imports its most recent conversations.',
  timeoutSeconds: 30,
  handler: instagramOnConnectHandler,
});
