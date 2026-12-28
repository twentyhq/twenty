import { computeUpdateMultipleRecordsInput } from '@/object-record/record-update-multiple/utils/computeUpdateMultipleRecordsInput';
import { sanitizeRecordInput } from '@/object-record/utils/sanitizeRecordInput';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

describe('computeUpdateMultipleRecordsInput', () => {
  const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
  const petObjectMetadataItem = getMockObjectMetadataItemOrThrow('pet');
  const rocketObjectMetadataId = getMockObjectMetadataItemOrThrow('rocket').id;

  it('should set the selected target join column and clear the other targets', () => {
    const updateManyRecordsInput = computeUpdateMultipleRecordsInput({
      fieldUpdates: {
        name: 'Rex',
        polymorphicOwner: {
          targetObjectMetadataId: rocketObjectMetadataId,
          id: 'record-id',
        },
      },
      fieldMetadataItems: petObjectMetadataItem.fields,
      objectMetadataItems,
    });

    expect(updateManyRecordsInput).toEqual({
      name: 'Rex',
      polymorphicOwnerRocketId: 'record-id',
      polymorphicOwnerSurveyResultId: null,
    });
  });

  it('should produce an input that survives record input sanitization', () => {
    const updateManyRecordsInput = computeUpdateMultipleRecordsInput({
      fieldUpdates: {
        polymorphicOwner: {
          targetObjectMetadataId: rocketObjectMetadataId,
          id: 'record-id',
        },
      },
      fieldMetadataItems: petObjectMetadataItem.fields,
      objectMetadataItems,
    });

    expect(
      sanitizeRecordInput({
        objectMetadataItem: petObjectMetadataItem,
        recordInput: updateManyRecordsInput,
      }),
    ).toEqual({
      polymorphicOwnerRocketId: 'record-id',
      polymorphicOwnerSurveyResultId: null,
    });
  });

  it('should clear every target join column when the morph relation is set to null', () => {
    const updateManyRecordsInput = computeUpdateMultipleRecordsInput({
      fieldUpdates: { polymorphicOwner: null },
      fieldMetadataItems: petObjectMetadataItem.fields,
      objectMetadataItems,
    });

    expect(updateManyRecordsInput).toEqual({
      polymorphicOwnerRocketId: null,
      polymorphicOwnerSurveyResultId: null,
    });
  });

  it('should leave the morph relation untouched when its edit was discarded', () => {
    const updateManyRecordsInput = computeUpdateMultipleRecordsInput({
      fieldUpdates: { name: 'Rex', polymorphicOwner: undefined },
      fieldMetadataItems: petObjectMetadataItem.fields,
      objectMetadataItems,
    });

    expect(updateManyRecordsInput).toEqual({ name: 'Rex' });
  });

  it('should keep the other field updates as they are', () => {
    const fieldUpdates = {
      name: 'Rex',
      age: undefined,
      interestingFacts: null,
    };

    const updateManyRecordsInput = computeUpdateMultipleRecordsInput({
      fieldUpdates,
      fieldMetadataItems: petObjectMetadataItem.fields,
      objectMetadataItems,
    });

    expect(updateManyRecordsInput).toEqual(fieldUpdates);
  });
});
