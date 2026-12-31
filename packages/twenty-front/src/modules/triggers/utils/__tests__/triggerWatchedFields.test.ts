import { getTriggerWatchedFieldMetadataIds } from '@/triggers/utils/getTriggerWatchedFieldMetadataIds';
import { getTriggerWatchedFieldNames } from '@/triggers/utils/getTriggerWatchedFieldNames';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const objectMetadataItem = getMockObjectMetadataItemOrThrow('person');

describe('watched fields of a trigger', () => {
  it('names a relation to one record by its id field, both ways', () => {
    const fieldNames = ['companyId', 'jobTitle'];
    const watchedFieldMetadataIds = getTriggerWatchedFieldMetadataIds({
      objectMetadataItem,
      fieldNames,
    });

    expect(watchedFieldMetadataIds).toHaveLength(2);
    expect(
      getTriggerWatchedFieldNames({
        objectMetadataItem,
        watchedFieldMetadataIds,
      }).sort(),
    ).toEqual(fieldNames);
  });

  it('watches every field when none is selected', () => {
    expect(
      getTriggerWatchedFieldMetadataIds({ objectMetadataItem, fieldNames: [] }),
    ).toBeNull();
    expect(
      getTriggerWatchedFieldNames({
        objectMetadataItem,
        watchedFieldMetadataIds: null,
      }),
    ).toEqual([]);
  });
});
