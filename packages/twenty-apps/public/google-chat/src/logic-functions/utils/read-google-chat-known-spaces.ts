import { isArray } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import { GOOGLE_CHAT_KNOWN_SPACES_KV_KEY } from 'src/logic-functions/constants/google-chat-known-spaces-kv-key';
import { type GoogleChatKnownSpace } from 'src/logic-functions/types/google-chat-known-space.type';
import { readGoogleChatConnectedDomains } from 'src/logic-functions/utils/read-google-chat-connected-domains';

export const readGoogleChatKnownSpaces = async (): Promise<
  GoogleChatKnownSpace[]
> => {
  const knownSpaces = await kv.get<GoogleChatKnownSpace[]>(
    GOOGLE_CHAT_KNOWN_SPACES_KV_KEY,
  );

  if (!isArray(knownSpaces)) {
    return [];
  }

  // A space stays reachable only while the organization that brought the app into it is connected to this workspace
  const connectedDomainIds = (await readGoogleChatConnectedDomains()).map(
    ({ domainId }) => domainId,
  );

  return knownSpaces.filter(({ domainId }) =>
    connectedDomainIds.includes(domainId),
  );
};
