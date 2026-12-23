import { useMemo } from 'react';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type TimelineActivity } from '@/activities/timeline-activities/types/TimelineActivity';
import { type TimelineActivityTypeMaps } from '@/activities/timeline-activities/types/TimelineActivityTypeMaps';
import { getLinkedRecordsOperationSignatures } from '@/activities/timeline-activities/utils/getLinkedRecordsOperationSignatures';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useCombinedFindManyRecords } from '@/object-record/multiple-objects/hooks/useCombinedFindManyRecords';

export const useLinkedRecordsIdentifiers = ({
  timelineActivities,
  objectMetadataItems,
  timelineActivityTypeMaps,
}: {
  timelineActivities: TimelineActivity[];
  objectMetadataItems: EnrichedObjectMetadataItem[];
  timelineActivityTypeMaps: TimelineActivityTypeMaps;
}) => {
  const operationSignatures = useMemo(
    () =>
      getLinkedRecordsOperationSignatures({
        timelineActivities,
        objectMetadataItems,
        timelineActivityTypeMaps,
      }),
    [objectMetadataItems, timelineActivities, timelineActivityTypeMaps],
  );

  return useCombinedFindManyRecords({
    operationSignatures,
    skip: !isNonEmptyArray(operationSignatures),
  });
};
