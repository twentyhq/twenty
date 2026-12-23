import { STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/timeline';

import { type TimelineActivity } from '@/activities/timeline-activities/types/TimelineActivity';
import { type TimelineActivityType } from '@/activities/timeline-activities/types/TimelineActivityType';
import { getLinkedRecordsOperationSignatures } from '@/activities/timeline-activities/utils/getLinkedRecordsOperationSignatures';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';

const buildObjectMetadataItem = (nameSingular: string) =>
  ({
    id: `${nameSingular}-object-id`,
    nameSingular,
    universalIdentifier: `${nameSingular}-object-universal-identifier`,
    labelIdentifierFieldMetadataId: 'title-field-id',
    fields: [{ id: 'title-field-id', name: 'title' }],
  }) as EnrichedObjectMetadataItem;

const buildTimelineActivity = ({
  nameSingular,
  timelineActivityTypeId,
}: {
  nameSingular: string;
  timelineActivityTypeId: string | null;
}) =>
  ({
    linkedObjectMetadataId: `${nameSingular}-object-id`,
    linkedRecordId: `${nameSingular}-id`,
    timelineActivityTypeId,
    timelineActivityTypeSnapshot: null,
  }) as TimelineActivity;

const callLinkedType = {
  id: 'call-linked-type-id',
  frontComponentUniversalIdentifier:
    STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS.call,
} as TimelineActivityType;

const timelineActivityTypeMaps = {
  byId: new Map([[callLinkedType.id, callLinkedType]]),
  byUniversalIdentifier: new Map<string, TimelineActivityType>(),
};

describe('getLinkedRecordsOperationSignatures', () => {
  it('adds the fields the row renderer reads to its object only', () => {
    const operationSignatures = getLinkedRecordsOperationSignatures({
      timelineActivities: [
        buildTimelineActivity({
          nameSingular: 'call',
          timelineActivityTypeId: callLinkedType.id,
        }),
        buildTimelineActivity({
          nameSingular: 'note',
          timelineActivityTypeId: null,
        }),
      ],
      objectMetadataItems: [
        buildObjectMetadataItem('call'),
        buildObjectMetadataItem('note'),
      ],
      timelineActivityTypeMaps,
    });

    expect(operationSignatures).toEqual([
      {
        objectNameSingular: 'call',
        variables: { filter: { id: { in: ['call-id'] } } },
        fields: { id: true, title: true, direction: true, status: true },
      },
      {
        objectNameSingular: 'note',
        variables: { filter: { id: { in: ['note-id'] } } },
        fields: { id: true, title: true },
      },
    ]);
  });
});
