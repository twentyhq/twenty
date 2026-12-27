import { getRelationFilterTargetObjectMetadataItems } from '@/views/utils/getRelationFilterTargetObjectMetadataItems';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
const personMetadataItem = getMockObjectMetadataItemOrThrow('person');

const getTargetObjectNames = ({
  fieldName,
  subFieldName,
}: {
  fieldName: string;
  subFieldName?: string;
}) =>
  getRelationFilterTargetObjectMetadataItems({
    fieldMetadataItem: getMockFieldMetadataItemOrThrow({
      objectMetadataItem: personMetadataItem,
      fieldName,
    }),
    objectMetadataItems,
    subFieldName,
  }).map(({ nameSingular }) => nameSingular);

describe('getRelationFilterTargetObjectMetadataItems', () => {
  it('should return the object a relation field points to', () => {
    expect(getTargetObjectNames({ fieldName: 'company' })).toEqual(['company']);
  });

  it('should return workspace members when filtering on the member of an actor field', () => {
    expect(
      getTargetObjectNames({
        fieldName: 'createdBy',
        subFieldName: 'workspaceMemberId',
      }),
    ).toEqual(['workspaceMember']);
  });
});
