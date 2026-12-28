import { trackLatestRecordUpdate } from '@/object-record/utils/trackLatestRecordUpdate';

const recordId = 'person-1';
const createPerson = (city: string) => ({
  __typename: 'Person',
  id: recordId,
  city,
});

describe('trackLatestRecordUpdate', () => {
  it('keeps the record as it was before the first of several overlapping updates', () => {
    const firstUpdate = trackLatestRecordUpdate({
      recordId,
      recordBeforeUpdate: createPerson('Paris'),
    });
    const overlappingUpdate = trackLatestRecordUpdate({
      recordId,
      recordBeforeUpdate: createPerson('London'),
    });

    expect(firstUpdate.isSuperseded()).toBe(true);
    expect(overlappingUpdate.recordBeforePendingUpdates).toEqual(
      createPerson('Paris'),
    );

    firstUpdate.settle();
    overlappingUpdate.settle();

    const laterUpdate = trackLatestRecordUpdate({
      recordId,
      recordBeforeUpdate: createPerson('London'),
    });
    expect(laterUpdate.recordBeforePendingUpdates).toEqual(
      createPerson('London'),
    );
    laterUpdate.settle();
  });
});
