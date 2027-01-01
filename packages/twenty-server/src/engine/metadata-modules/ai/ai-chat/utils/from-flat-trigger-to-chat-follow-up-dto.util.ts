import { isDefined } from 'twenty-shared/utils';

import { type ChatFollowUpDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/chat-follow-up.dto';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type FlatEventMetadata } from 'src/engine/metadata-modules/flat-event-metadata/types/flat-event-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { findTriggerRecordEventName } from 'src/engine/metadata-modules/flat-trigger/utils/find-trigger-record-event-name.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';

type FromFlatTriggerToChatFollowUpDtoArgs = {
  flatTrigger: FlatTrigger;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatEventMetadataMaps: Pick<
    FlatEntityMaps<FlatEventMetadata>,
    'byUniversalIdentifier'
  >;
  flatApplicationMaps: Pick<FlatApplicationCacheMaps, 'byId'>;
};

export const fromFlatTriggerToChatFollowUpDto = ({
  flatTrigger,
  flatObjectMetadataMaps,
  flatEventMetadataMaps,
  flatApplicationMaps,
}: FromFlatTriggerToChatFollowUpDtoArgs): ChatFollowUpDTO => {
  const followedFlatEventMetadata = isFlatTriggerOfType(
    flatTrigger,
    'APP_EVENT',
  )
    ? flatEventMetadataMaps.byUniversalIdentifier[
        flatTrigger.universalSettings.eventUniversalIdentifier
      ]
    : undefined;

  return {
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
    appEventLabel: followedFlatEventMetadata?.label ?? null,
    appEventApplicationName: isDefined(followedFlatEventMetadata)
      ? (flatApplicationMaps.byId[followedFlatEventMetadata.applicationId]
          ?.name ?? null)
      : null,
    expiresAt: isDefined(flatTrigger.expiresAt)
      ? new Date(flatTrigger.expiresAt)
      : null,
  };
};
