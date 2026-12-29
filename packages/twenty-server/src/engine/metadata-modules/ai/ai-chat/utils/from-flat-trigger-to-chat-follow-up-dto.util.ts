import { isDefined } from 'twenty-shared/utils';

import { type ChatFollowUpDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/chat-follow-up.dto';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { findTriggerRecordEventName } from 'src/engine/metadata-modules/flat-trigger/utils/find-trigger-record-event-name.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';

export const fromFlatTriggerToChatFollowUpDto = ({
  flatTrigger,
  flatObjectMetadataMaps,
}: {
  flatTrigger: FlatTrigger;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
}): ChatFollowUpDTO => ({
  id: flatTrigger.id,
  instructions: flatTrigger.targetSettings?.instructions ?? '',
  runsOnceAt: isFlatTriggerOfType(flatTrigger, 'ONCE')
    ? new Date(flatTrigger.universalSettings.at)
    : null,
  cronPattern: isFlatTriggerOfType(flatTrigger, 'CRON')
    ? flatTrigger.universalSettings.pattern
    : null,
  recordEventName: findTriggerRecordEventName({
    flatTrigger,
    flatObjectMetadataMaps,
  }),
  expiresAt: isDefined(flatTrigger.expiresAt)
    ? new Date(flatTrigger.expiresAt)
    : null,
});
