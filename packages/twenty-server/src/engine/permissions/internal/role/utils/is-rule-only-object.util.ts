/* @license Enterprise */

import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

// Chats are reached through rules on their owner, participants and channels:
// no role reaches every chat, so limiting roles have nothing to narrow there
const RULE_ONLY_OBJECT_UNIVERSAL_IDENTIFIERS: string[] = [
  STANDARD_OBJECTS.agentChatThread.universalIdentifier,
  STANDARD_OBJECTS.agentChatThreadParticipant.universalIdentifier,
  STANDARD_OBJECTS.agentChatThreadTarget.universalIdentifier,
];

export const isRuleOnlyObject = (
  flatObjectMetadata: Pick<FlatObjectMetadata, 'universalIdentifier'>,
): boolean =>
  RULE_ONLY_OBJECT_UNIVERSAL_IDENTIFIERS.includes(
    flatObjectMetadata.universalIdentifier,
  );
