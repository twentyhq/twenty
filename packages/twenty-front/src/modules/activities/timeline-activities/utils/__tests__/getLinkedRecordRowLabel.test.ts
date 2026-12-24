import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { getLinkedRecordRowLabel } from '@/activities/timeline-activities/utils/getLinkedRecordRowLabel';

const MISSED_CALL = {
  id: 'call-id',
  __typename: 'Call',
  direction: 'INBOUND',
  status: 'NO_ANSWER',
};

describe('getLinkedRecordRowLabel', () => {
  it('says what happened for an object that has a row label', () => {
    expect(
      getLinkedRecordRowLabel({
        linkedObjectMetadataItem: STANDARD_OBJECTS.call,
        linkedRecord: MISSED_CALL,
        isLinkedRecordLoading: false,
      }),
    ).toBe('logged a missed call');
  });

  it.each([
    ['the record', null],
    ['its fields', { id: 'call-id', __typename: 'Call' }],
  ])(
    'stays blank while %s load instead of showing a wording that will change',
    (_missing, linkedRecord) => {
      expect(
        getLinkedRecordRowLabel({
          linkedObjectMetadataItem: STANDARD_OBJECTS.call,
          linkedRecord,
          isLinkedRecordLoading: true,
        }),
      ).toBe('');
    },
  );

  it('keeps the wording of a loaded record while other records load', () => {
    expect(
      getLinkedRecordRowLabel({
        linkedObjectMetadataItem: STANDARD_OBJECTS.call,
        linkedRecord: MISSED_CALL,
        isLinkedRecordLoading: true,
      }),
    ).toBe('logged a missed call');
  });

  it.each([
    ['the object has no row label', STANDARD_OBJECTS.message, MISSED_CALL],
    ['the record could not be loaded', STANDARD_OBJECTS.call, null],
    [
      'the fields are not readable',
      STANDARD_OBJECTS.call,
      { id: 'call-id', __typename: 'Call' },
    ],
    ['the linked object is unknown', null, MISSED_CALL],
  ])(
    'returns null when %s',
    (_reason, linkedObjectMetadataItem, linkedRecord) => {
      expect(
        getLinkedRecordRowLabel({
          linkedObjectMetadataItem,
          linkedRecord,
          isLinkedRecordLoading: false,
        }),
      ).toBeNull();
    },
  );
});
