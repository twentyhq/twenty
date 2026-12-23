import { STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/timeline';

import { type TimelineActivityType } from '@/activities/timeline-activities/types/TimelineActivityType';
import { getLinkedRecordsOperationSignatures } from '@/activities/timeline-activities/utils/getLinkedRecordsOperationSignatures';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const companyMetadataItem = getMockObjectMetadataItemOrThrow('company');
const noteMetadataItem = getMockObjectMetadataItemOrThrow('note');

const rowRendererType: TimelineActivityType = {
  id: '00000000-0000-4000-8000-000000000001',
  universalIdentifier: '00000000-0000-4000-8000-000000000002',
  name: 'callLinked',
  label: 'made or received a call',
  action: null,
  icon: 'IconPhone',
  objectUniversalIdentifier: null,
  frontComponentUniversalIdentifier:
    STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS.call,
};

const getLabelIdentifierFieldName = (
  objectMetadataItem: typeof companyMetadataItem,
) =>
  objectMetadataItem.fields.find(
    (field) => field.id === objectMetadataItem.labelIdentifierFieldMetadataId,
  )?.name ?? '';

describe('getLinkedRecordsOperationSignatures', () => {
  it('adds the fields the row renderer reads to its object only', () => {
    const operationSignatures = getLinkedRecordsOperationSignatures({
      timelineActivities: [
        {
          properties: {},
          linkedObjectMetadataId: companyMetadataItem.id,
          linkedRecordId: 'company-id',
          timelineActivityTypeId: rowRendererType.id,
          timelineActivityTypeSnapshot: null,
        },
        {
          properties: {},
          linkedObjectMetadataId: noteMetadataItem.id,
          linkedRecordId: 'note-id',
          timelineActivityTypeId: null,
          timelineActivityTypeSnapshot: null,
        },
      ],
      objectMetadataItems: [companyMetadataItem, noteMetadataItem],
      timelineActivityTypeMaps: {
        byId: new Map([[rowRendererType.id, rowRendererType]]),
        byUniversalIdentifier: new Map(),
      },
    });

    expect(operationSignatures).toEqual([
      {
        objectNameSingular: 'company',
        variables: { filter: { id: { in: ['company-id'] } } },
        fields: {
          id: true,
          [getLabelIdentifierFieldName(companyMetadataItem)]: true,
          direction: true,
          status: true,
        },
      },
      {
        objectNameSingular: 'note',
        variables: { filter: { id: { in: ['note-id'] } } },
        fields: {
          id: true,
          [getLabelIdentifierFieldName(noteMetadataItem)]: true,
        },
      },
    ]);
  });

  it('lists each record once and skips activities it cannot resolve', () => {
    const operationSignatures = getLinkedRecordsOperationSignatures({
      timelineActivities: [
        {
          properties: {},
          linkedObjectMetadataId: noteMetadataItem.id,
          linkedRecordId: 'note-id',
        },
        {
          properties: {},
          linkedObjectMetadataId: noteMetadataItem.id,
          linkedRecordId: 'note-id',
        },
        {
          properties: {},
          linkedObjectMetadataId: noteMetadataItem.id,
          linkedRecordId: null,
        },
        {
          properties: {},
          linkedObjectMetadataId: 'unknown-object-id',
          linkedRecordId: 'unknown-id',
        },
      ],
      objectMetadataItems: [noteMetadataItem],
      timelineActivityTypeMaps: {
        byId: new Map(),
        byUniversalIdentifier: new Map(),
      },
    });

    expect(operationSignatures).toEqual([
      expect.objectContaining({
        objectNameSingular: 'note',
        variables: { filter: { id: { in: ['note-id'] } } },
      }),
    ]);
  });
});
