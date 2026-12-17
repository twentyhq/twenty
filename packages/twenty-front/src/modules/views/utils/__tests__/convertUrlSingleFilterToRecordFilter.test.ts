import { convertUrlSingleFilterToRecordFilter } from '@/views/utils/convertUrlSingleFilterToRecordFilter';
import { ViewFilterOperand } from 'twenty-shared/types';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const opportunity = getMockObjectMetadataItemOrThrow('opportunity');
const accountOwnerField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: getMockObjectMetadataItemOrThrow('company'),
  fieldName: 'accountOwner',
});

const convertCompanyFilter = (relationTargetField: string) =>
  convertUrlSingleFilterToRecordFilter({
    urlSingleFilter: {
      field: 'company',
      relationTargetField,
      op: ViewFilterOperand.IS,
      value: '{"isCurrentWorkspaceMemberSelected":true,"selectedRecordIds":[]}',
    },
    objectMetadataItem: opportunity,
    objectMetadataItems: getTestEnrichedObjectMetadataItemsMock(),
    positionInGroup: 0,
  });

describe('convertUrlSingleFilterToRecordFilter', () => {
  it('filters on the relation target field', () => {
    expect(convertCompanyFilter('accountOwner')).toMatchObject({
      relationTargetFieldMetadataId: accountOwnerField.id,
      type: 'RELATION',
      label: 'Company → Account Owner',
    });
  });

  it('drops a filter whose relation target is unknown', () => {
    expect(convertCompanyFilter('unknownField')).toBeNull();
  });
});
