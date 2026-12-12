import { isDefined } from 'twenty-shared/utils';

import { LEGACY_AGENT_CHAT_OBJECT_NAMES_BY_UNIVERSAL_IDENTIFIER } from 'src/database/commands/upgrade-version-command/2-42/constants/legacy-agent-chat-object-names-by-universal-identifier.constant';
import { LEGACY_AGENT_CHAT_OBJECT_OPEN_RECORD_IN } from 'src/database/commands/upgrade-version-command/2-42/constants/legacy-agent-chat-object-open-record-in.constant';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

export const applyLegacyAgentChatOpenRecordInToFlatObjectMetadata = (
  flatObjectMetadata: FlatObjectMetadata,
): FlatObjectMetadata => {
  const isLegacyAgentChatObject = isDefined(
    LEGACY_AGENT_CHAT_OBJECT_NAMES_BY_UNIVERSAL_IDENTIFIER[
      flatObjectMetadata.universalIdentifier
    ],
  );

  if (!isLegacyAgentChatObject) {
    return flatObjectMetadata;
  }

  return {
    ...flatObjectMetadata,
    openRecordIn: LEGACY_AGENT_CHAT_OBJECT_OPEN_RECORD_IN,
  };
};
