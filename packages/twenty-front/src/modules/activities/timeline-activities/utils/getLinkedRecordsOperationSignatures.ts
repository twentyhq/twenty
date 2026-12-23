import {
  type RecordGqlFields,
  type RecordGqlOperationSignature,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getStandardTimelineActivityRenderer } from '@/activities/timeline-activities/rows/components/StandardTimelineActivityRenderer';
import { type TimelineActivity } from '@/activities/timeline-activities/types/TimelineActivity';
import { type TimelineActivityTypeMaps } from '@/activities/timeline-activities/types/TimelineActivityTypeMaps';
import { getTimelineActivityType } from '@/activities/timeline-activities/utils/getTimelineActivityType';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';

export const getLinkedRecordsOperationSignatures = ({
  timelineActivities,
  objectMetadataItems,
  timelineActivityTypeMaps,
}: {
  timelineActivities: TimelineActivity[];
  objectMetadataItems: EnrichedObjectMetadataItem[];
  timelineActivityTypeMaps: TimelineActivityTypeMaps;
}): RecordGqlOperationSignature[] => {
  const objectMetadataItemById = new Map(
    objectMetadataItems.map((objectMetadataItem) => [
      objectMetadataItem.id,
      objectMetadataItem,
    ]),
  );
  const objectMetadataItemByUniversalIdentifier = new Map(
    objectMetadataItems.map((objectMetadataItem) => [
      objectMetadataItem.universalIdentifier,
      objectMetadataItem,
    ]),
  );
  const recordIdsByObjectMetadataId = new Map<string, Set<string>>();
  const rendererFieldsByObjectMetadataId = new Map<string, RecordGqlFields>();

  for (const timelineActivity of timelineActivities) {
    if (
      !isDefined(timelineActivity.linkedObjectMetadataId) ||
      !isDefined(timelineActivity.linkedRecordId)
    ) {
      continue;
    }

    const linkedObjectMetadataItem =
      objectMetadataItemById.get(timelineActivity.linkedObjectMetadataId) ??
      (isDefined(
        timelineActivity.timelineActivityTypeSnapshot
          ?.objectUniversalIdentifier,
      )
        ? objectMetadataItemByUniversalIdentifier.get(
            timelineActivity.timelineActivityTypeSnapshot
              .objectUniversalIdentifier,
          )
        : undefined);

    if (!isDefined(linkedObjectMetadataItem)) {
      continue;
    }

    const recordIds =
      recordIdsByObjectMetadataId.get(linkedObjectMetadataItem.id) ??
      new Set<string>();

    recordIds.add(timelineActivity.linkedRecordId);
    recordIdsByObjectMetadataId.set(linkedObjectMetadataItem.id, recordIds);

    const rendererFields = getStandardTimelineActivityRenderer(
      getTimelineActivityType(timelineActivity, timelineActivityTypeMaps)
        ?.frontComponentUniversalIdentifier,
    )?.linkedRecordFields;

    if (isDefined(rendererFields)) {
      rendererFieldsByObjectMetadataId.set(linkedObjectMetadataItem.id, {
        ...rendererFieldsByObjectMetadataId.get(linkedObjectMetadataItem.id),
        ...rendererFields,
      });
    }
  }

  return [...recordIdsByObjectMetadataId.entries()]
    .map(([objectMetadataId, recordIds]) => {
      const objectMetadataItem = objectMetadataItemById.get(objectMetadataId);
      const labelIdentifierField = objectMetadataItem?.fields.find(
        (field) =>
          field.id === objectMetadataItem.labelIdentifierFieldMetadataId,
      );

      if (!isDefined(objectMetadataItem) || !isDefined(labelIdentifierField)) {
        return undefined;
      }

      return {
        objectNameSingular: objectMetadataItem.nameSingular,
        variables: { filter: { id: { in: [...recordIds] } } },
        fields: {
          ...rendererFieldsByObjectMetadataId.get(objectMetadataId),
          id: true,
          [labelIdentifierField.name]: true,
        },
      } satisfies RecordGqlOperationSignature;
    })
    .filter(isDefined);
};
