/* @license Enterprise */

import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { type FeatureFlagKey } from 'twenty-shared/types';

import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { isRecordSharingEnabled } from 'src/engine/permissions/record-share/utils/is-record-sharing-enabled.util';

// Chats are reached through rules on their participants and channels
const OBJECT_UNIVERSAL_IDENTIFIERS_WITHOUT_RECORD_SHARES: string[] = [
  STANDARD_OBJECTS.agentChatThread.universalIdentifier,
  STANDARD_OBJECTS.agentChatThreadParticipant.universalIdentifier,
];

export const areRecordSharesApplied = ({
  flatObjectMetadata,
  featureFlagsMap,
}: {
  flatObjectMetadata: Pick<FlatObjectMetadata, 'universalIdentifier'>;
  featureFlagsMap: Partial<Record<FeatureFlagKey, boolean>>;
}): boolean =>
  !OBJECT_UNIVERSAL_IDENTIFIERS_WITHOUT_RECORD_SHARES.includes(
    flatObjectMetadata.universalIdentifier,
  ) && isRecordSharingEnabled({ featureFlagsMap });
