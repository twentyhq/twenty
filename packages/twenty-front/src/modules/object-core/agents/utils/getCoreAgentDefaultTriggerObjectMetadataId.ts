import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type Trigger } from '@/triggers/types/Trigger';

export const getCoreAgentDefaultTriggerObjectMetadataId = ({
  triggers,
  objectMetadataItems,
}: {
  triggers: Pick<Trigger, 'settings'>[];
  objectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'id' | 'nameSingular'
  >[];
}): string | undefined => {
  const existingObjectMetadataItem = triggers
    .map(({ settings }) =>
      settings.__typename === 'TriggerDatabaseEventSettings'
        ? objectMetadataItems.find(({ id }) => id === settings.objectMetadataId)
        : undefined,
    )
    .find(isDefined);

  return (
    existingObjectMetadataItem ??
    objectMetadataItems.find(
      ({ nameSingular }) => nameSingular === StandardObjectNameSingular.Person,
    ) ??
    objectMetadataItems.at(0)
  )?.id;
};
