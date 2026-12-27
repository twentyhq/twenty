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

import { PERSON_LINKEDIN_LINK_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/person-linkedin-link-field-universal-identifier.constant';
import {
  LINKEDIN_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  LINKEDIN_ON_CONNECT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { type LinkedinConnectionHookPayload } from 'src/logic-functions/types/linkedin-connection-hook-payload.type';
import { getLinkedinUnipileAccountLinkedAt } from 'src/logic-functions/utils/linkedin-unipile-account-linked-at-kv.util';
import { bindLinkedinMessagingProvider } from 'src/logic-functions/utils/bind-linkedin-messaging-provider.util';
import { buildLinkedinProfileHandle } from 'src/logic-functions/utils/build-linkedin-profile-handle.util';
import { getLinkedinSettings } from 'src/logic-functions/utils/get-linkedin-settings.util';
import { restartLinkedinHistoryImport } from 'src/logic-functions/utils/restart-linkedin-history-import.util';
import { storeLinkedinDefaultImportPolicy } from 'src/logic-functions/utils/store-linkedin-default-import-policy.util';
import { getUnipileAccountClaimKey } from 'src/unipile/utils/get-unipile-account-claim-key.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

export const linkedinOnConnectHandler = async ({
  connectedAccountId,
}: LinkedinConnectionHookPayload): Promise<{
  messageChannelId: string | null;
}> => {
  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;

  if (!isNonEmptyString(unipileAccountId)) {
    throw new Error(
      `LinkedIn connection ${connectedAccountId} has no Unipile account`,
    );
  }

  // A disconnect clears this record, so a retry queued before it does not resume the archived connection
  const linkedAt = await getLinkedinUnipileAccountLinkedAt(unipileAccountId);

  if (!isNonEmptyString(linkedAt)) {
    return { messageChannelId: null };
  }

  const [existingChannel] = await listMessageChannels({ connectedAccountId });

  if (isDefined(existingChannel)) {
    await bindLinkedinMessagingProvider(existingChannel);
  }

  const channel =
    existingChannel ??
    (await (async () => {
      const profile = await getUnipileUser({
        accountId: unipileAccountId,
        userId: 'me',
      });

      return createMessageChannel({
        connectedAccountId,
        handle: buildLinkedinProfileHandle(profile),
        displayName: profile.display_name,
        visibility: 'METADATA',
        participantHandleFieldUniversalIdentifier:
          PERSON_LINKEDIN_LINK_FIELD_UNIVERSAL_IDENTIFIER,
        messagingProvider: {
          universalIdentifier: LINKEDIN_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
        },
      });
    })());

  if (!isDefined(existingChannel)) {
    await storeLinkedinDefaultImportPolicy(connectedAccountId);
  }

  // Disconnecting keeps the channel with sync disabled, so connecting the account again turns it back on
  if (isDefined(existingChannel) && !existingChannel.isSyncEnabled) {
    await updateMessageChannel({ id: existingChannel.id, isSyncEnabled: true });
  }

  await kv.set(getUnipileAccountClaimKey(unipileAccountId), undefined, {
    scope: 'SERVER',
  });

  await restartLinkedinHistoryImport({
    connectedAccountId,
    settings: await getLinkedinSettings(connectedAccountId),
  });

  return { messageChannelId: channel.id };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-on-connect',
  description:
    'Creates the message channel of a LinkedIn connection and imports its most recent conversations.',
  timeoutSeconds: 30,
  handler: linkedinOnConnectHandler,
});
