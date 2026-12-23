import {
  type RecordGqlFields,
  type RecordGqlOperationSignature,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getStandardTimelineActivityRenderer } from '@/activities/timeline-activities/rows/components/StandardTimelineActivityRenderer';
import { type FilterableTimelineActivity } from '@/activities/timeline-activities/types/FilterableTimelineActivity';
import { type TimelineActivity } from '@/activities/timeline-activities/types/TimelineActivity';
import { type TimelineActivityTypeMaps } from '@/activities/timeline-activities/types/TimelineActivityTypeMaps';
import { getTimelineActivityLinkedObjectMetadataItem } from '@/activities/timeline-activities/utils/getTimelineActivityLinkedObjectMetadataItem';
import { getTimelineActivityType } from '@/activities/timeline-activities/utils/getTimelineActivityType';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';

type LinkedRecordTimelineActivity = FilterableTimelineActivity &
  Pick<TimelineActivity, 'linkedRecordId'>;

export const getLinkedRecordsOperationSignatures = ({
  timelineActivities,
  objectMetadataItems,
  timelineActivityTypeMaps,
}: {
  timelineActivities: LinkedRecordTimelineActivity[];
  objectMetadataItems: EnrichedObjectMetadataItem[];
  timelineActivityTypeMaps: TimelineActivityTypeMaps;
}): RecordGqlOperationSignature[] => {
  const recordIdsByObjectMetadataItem = new Map<
    EnrichedObjectMetadataItem,
    Set<string>
  >();
  const rendererFieldsByObjectMetadataItem = new Map<
    EnrichedObjectMetadataItem,
    RecordGqlFields
  >();

  for (const timelineActivity of timelineActivities) {
    if (
      !isDefined(timelineActivity.linkedObjectMetadataId) ||
      !isDefined(timelineActivity.linkedRecordId)
    ) {
      continue;
    }

    const linkedObjectMetadataItem =
      getTimelineActivityLinkedObjectMetadataItem({
        timelineActivity,
        timelineActivityTypeMaps,
        objectMetadataItems,
      });

    if (!isDefined(linkedObjectMetadataItem)) {
      continue;
    }

    const recordIds =
      recordIdsByObjectMetadataItem.get(linkedObjectMetadataItem) ??
      new Set<string>();

    recordIds.add(timelineActivity.linkedRecordId);
    recordIdsByObjectMetadataItem.set(linkedObjectMetadataItem, recordIds);

    const rendererFields = getStandardTimelineActivityRenderer(
      getTimelineActivityType(timelineActivity, timelineActivityTypeMaps)
        ?.frontComponentUniversalIdentifier,
    )?.linkedRecordFields;

    if (isDefined(rendererFields)) {
      rendererFieldsByObjectMetadataItem.set(linkedObjectMetadataItem, {
        ...rendererFieldsByObjectMetadataItem.get(linkedObjectMetadataItem),
        ...rendererFields,
      });
    }
  }

  return [...recordIdsByObjectMetadataItem.entries()]
    .map(([objectMetadataItem, recordIds]) => {
      const labelIdentifierField = objectMetadataItem.fields.find(
        (field) =>
          field.id === objectMetadataItem.labelIdentifierFieldMetadataId,
      );

      if (!isDefined(labelIdentifierField)) {
        return undefined;
      }

      return {
        objectNameSingular: objectMetadataItem.nameSingular,
        variables: { filter: { id: { in: [...recordIds] } } },
        fields: {
          ...rendererFieldsByObjectMetadataItem.get(objectMetadataItem),
          id: true,
          [labelIdentifierField.name]: true,
        },
      } satisfies RecordGqlOperationSignature;
    })
    .filter(isDefined);
};
