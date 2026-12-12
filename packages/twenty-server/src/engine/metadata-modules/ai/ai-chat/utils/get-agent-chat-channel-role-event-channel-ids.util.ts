import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type MetadataEvent } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';

export const getAgentChatChannelRoleEventChannelIds = (
  event: MetadataEvent,
): string[] =>
  [
    'before' in event.properties ? event.properties.before : undefined,
    'after' in event.properties ? event.properties.after : undefined,
  ].flatMap((channelRole) =>
    isDefined(channelRole) &&
    'channelId' in channelRole &&
    isString(channelRole.channelId)
      ? [channelRole.channelId]
      : [],
  );
