import { ViewFilterOperand } from 'twenty-shared/types';

import { getRecordGroupVisibilityFilters } from '@/views/utils/getRecordGroupVisibilityFilters';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const opportunity = getMockObjectMetadataItemOrThrow('opportunity');
const getFilters = (fieldName: string) => {
  const field = getMockFieldMetadataItemOrThrow({
    objectMetadataItem: opportunity,
    fieldName,
  });

  return getRecordGroupVisibilityFilters({
    view: {
      mainGroupByFieldMetadataId: field.id,
      viewGroups: [
        { id: 'group', fieldValue: 'NEW', isVisible: false, position: 0 },
      ],
    },
    fieldMetadataItems: opportunity.fields,
  });
};

describe('getRecordGroupVisibilityFilters', () => {
  it('matches no records when every relation group is hidden', () => {
    expect(getFilters('company')).toEqual({
      recordFilters: [],
      recordGroupGqlFilter: { id: { is: 'NULL' } },
    });
  });

  it('excludes the hidden option when grouping by a select field', () => {
    expect(getFilters('stage')).toMatchObject({
      recordFilters: [{ operand: ViewFilterOperand.IS_NOT, value: '["NEW"]' }],
      recordGroupGqlFilter: null,
    });
  });
});
