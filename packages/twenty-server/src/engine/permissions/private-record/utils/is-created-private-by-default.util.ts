/* @license Enterprise */

import { type FeatureFlagKey } from 'twenty-shared/types';

import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { isAgentChatRuleAccessEnabled } from 'src/engine/permissions/agent-chat-thread-access/utils/is-agent-chat-rule-access-enabled.util';
import { isPrivateByDefaultObject } from 'src/engine/permissions/private-record/utils/is-private-by-default-object.util';

// TODO(@charlesBochet): remove isPrivate once every workspace reaches chats through access rules
export const isCreatedPrivateByDefault = ({
  flatObjectMetadata,
  featureFlagsMap,
}: {
  flatObjectMetadata: Pick<FlatObjectMetadata, 'universalIdentifier'>;
  featureFlagsMap: Partial<Record<FeatureFlagKey, boolean>>;
}): boolean =>
  isPrivateByDefaultObject(flatObjectMetadata) &&
  !isAgentChatRuleAccessEnabled({ featureFlagsMap });
