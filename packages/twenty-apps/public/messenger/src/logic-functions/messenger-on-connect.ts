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

import { MESSENGER_CONNECT_HISTORY_IMPORT_DELAY_MILLISECONDS } from 'src/constants/messenger-history-import.constant';
import {
  MESSENGER_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  MESSENGER_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  PERSON_MESSENGER_PROFILE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { type MessengerConnectionHookPayload } from 'src/logic-functions/types/messenger-connection-hook-payload.type';
import { getMessengerUnipileAccountLinkedAt } from 'src/logic-functions/utils/messenger-unipile-account-linked-at-kv.util';
import { getMessengerChannelIdentityOrThrow } from 'src/logic-functions/utils/get-messenger-channel-identity-or-throw.util';
import { getMessengerSettings } from 'src/logic-functions/utils/get-messenger-settings.util';
import { restartMessengerHistoryImport } from 'src/logic-functions/utils/restart-messenger-history-import.util';
import { storeMessengerDefaultImportPolicy } from 'src/logic-functions/utils/store-messenger-default-import-policy.util';
import { getUnipileAccountClaimKey } from 'src/unipile/utils/get-unipile-account-claim-key.util';

export const messengerOnConnectHandler = async ({
  connectedAccountId,
}: MessengerConnectionHookPayload): Promise<{
  messageChannelId: string | null;
}> => {
  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;

  if (!isNonEmptyString(unipileAccountId)) {
    throw new Error(
      `Messenger connection ${connectedAccountId} has no Unipile account`,
    );
  }

  // A disconnect clears this record, so a retry queued before it does not resume the archived connection
  const linkedAt = await getMessengerUnipileAccountLinkedAt(unipileAccountId);

  if (!isNonEmptyString(linkedAt)) {
    return { messageChannelId: null };
  }

  const [existingChannel] = await listMessageChannels({ connectedAccountId });

  const channel =
    existingChannel ??
    (await createMessageChannel({
      connectedAccountId,
      ...(await getMessengerChannelIdentityOrThrow(unipileAccountId)),
      visibility: 'METADATA',
      participantHandleFieldUniversalIdentifier:
        PERSON_MESSENGER_PROFILE_FIELD_UNIVERSAL_IDENTIFIER,
      messagingProvider: {
        universalIdentifier: MESSENGER_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
      },
    }));

  if (!isDefined(existingChannel)) {
    await storeMessengerDefaultImportPolicy(connectedAccountId);
  }

  // Disconnecting keeps the channel with sync disabled, so connecting the account again turns it back on
  if (isDefined(existingChannel) && !existingChannel.isSyncEnabled) {
    await updateMessageChannel({ id: existingChannel.id, isSyncEnabled: true });
  }

  await kv.set(getUnipileAccountClaimKey(unipileAccountId), undefined, {
    scope: 'SERVER',
  });

  await restartMessengerHistoryImport({
    connectedAccountId,
    settings: await getMessengerSettings(connectedAccountId),
    delayMs: MESSENGER_CONNECT_HISTORY_IMPORT_DELAY_MILLISECONDS,
  });

  return { messageChannelId: channel.id };
};

export default defineLogicFunction({
  universalIdentifier: MESSENGER_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  name: 'messenger-on-connect',
  description:
    'Creates the message channel of a Messenger connection and imports its most recent conversations.',
  timeoutSeconds: 30,
  handler: messengerOnConnectHandler,
});
