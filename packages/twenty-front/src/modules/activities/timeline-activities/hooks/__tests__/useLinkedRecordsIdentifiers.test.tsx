import { renderHook } from '@testing-library/react';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { useLinkedRecordsIdentifiers } from '@/activities/timeline-activities/hooks/useLinkedRecordsIdentifiers';
import { type TimelineActivity } from '@/activities/timeline-activities/types/TimelineActivity';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useCombinedFindManyRecords } from '@/object-record/multiple-objects/hooks/useCombinedFindManyRecords';

const linkedRecordsResult = {
  notes: [{ id: 'note-id', __typename: 'Note', title: 'Quarterly plan' }],
};

jest.mock(
  '@/object-record/multiple-objects/hooks/useCombinedFindManyRecords',
  () => ({
    useCombinedFindManyRecords: jest.fn(() => ({
      loading: false,
      result: linkedRecordsResult,
    })),
  }),
);

describe('useLinkedRecordsIdentifiers', () => {
  it('returns fetched identifiers for collapsed-row store hydration', () => {
    const { result } = renderHook(() =>
      useLinkedRecordsIdentifiers({
        timelineActivities: [
          {
            linkedObjectMetadataId: 'note-object-id',
            linkedRecordId: 'note-id',
          } as TimelineActivity,
        ],
        objectMetadataItems: [
          {
            id: 'note-object-id',
            nameSingular: 'note',
            universalIdentifier: 'note-object-universal-identifier',
            labelIdentifierFieldMetadataId: 'title-field-id',
            fields: [{ id: 'title-field-id', name: 'title' }],
          } as EnrichedObjectMetadataItem,
        ],
      }),
    );

    expect(result.current.result).toEqual(linkedRecordsResult);
  });

  it('also requests the fields a row label reads, only for objects that have one', () => {
    renderHook(() =>
      useLinkedRecordsIdentifiers({
        timelineActivities: [
          {
            linkedObjectMetadataId: 'note-object-id',
            linkedRecordId: 'note-id',
          } as TimelineActivity,
          {
            linkedObjectMetadataId: 'call-object-id',
            linkedRecordId: 'call-id',
          } as TimelineActivity,
        ],
        objectMetadataItems: [
          {
            id: 'note-object-id',
            nameSingular: 'note',
            universalIdentifier: STANDARD_OBJECTS.note.universalIdentifier,
            labelIdentifierFieldMetadataId: 'note-title-field-id',
            fields: [{ id: 'note-title-field-id', name: 'title' }],
          } as EnrichedObjectMetadataItem,
          {
            id: 'call-object-id',
            nameSingular: 'call',
            universalIdentifier: STANDARD_OBJECTS.call.universalIdentifier,
            labelIdentifierFieldMetadataId: 'call-title-field-id',
            fields: [{ id: 'call-title-field-id', name: 'title' }],
          } as EnrichedObjectMetadataItem,
        ],
      }),
    );

    expect(useCombinedFindManyRecords).toHaveBeenLastCalledWith({
      operationSignatures: [
        expect.objectContaining({
          objectNameSingular: 'note',
          fields: { id: true, title: true },
        }),
        expect.objectContaining({
          objectNameSingular: 'call',
          fields: { id: true, title: true, direction: true, status: true },
        }),
      ],
      skip: false,
    });
  });
});
