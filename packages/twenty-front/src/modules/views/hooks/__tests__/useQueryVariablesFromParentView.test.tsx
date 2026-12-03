import { renderHook } from '@testing-library/react';

import { recordShowParentViewFamilyState } from '@/object-record/record-show/states/recordShowParentViewFamilyState';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { useQueryVariablesFromParentView } from '@/views/hooks/useQueryVariablesFromParentView';
import { ViewFilterOperand } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const COMPANY_RECORD_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';
const PERSON_OPENED_FROM_LIST_RECORD_ID =
  '20202020-2d40-4e49-8df4-9c6a049191de';
const PERSON_OPENED_DIRECTLY_RECORD_ID = '20202020-3ec3-4fe3-8997-b76aa0bfa408';

const personObjectMetadataItem = getMockObjectMetadataItemOrThrow('person');

const companyRelationFieldMetadataItem = personObjectMetadataItem.fields.find(
  (field) => field.name === 'company',
);

if (!isDefined(companyRelationFieldMetadataItem)) {
  throw new Error('Missing "company" field on the person object');
}

const companyRecordFilter: RecordFilter = {
  id: 'record-filter-1',
  fieldMetadataId: companyRelationFieldMetadataItem.id,
  operand: ViewFilterOperand.IS,
  value: JSON.stringify({
    isCurrentWorkspaceMemberSelected: false,
    isCurrentRecordSelected: false,
    selectedRecordIds: [COMPANY_RECORD_ID],
  }),
  displayValue: 'Acme',
  type: 'RELATION',
  label: 'Company',
};

const renderUseQueryVariablesFromParentView = (recordId: string) =>
  renderHook(
    () =>
      useQueryVariablesFromParentView({
        objectMetadataItem: personObjectMetadataItem,
        recordId,
      }),
    {
      wrapper: getJestMetadataAndApolloMocksWrapper({
        apolloMocks: [],
        onInitializeJotaiStore: (store) => {
          store.set(
            recordShowParentViewFamilyState.atomFamily(
              PERSON_OPENED_FROM_LIST_RECORD_ID,
            ),
            {
              parentViewFilterGroups: [],
              parentViewFilters: [companyRecordFilter],
              parentViewSorts: [],
            },
          );
        },
      }),
    },
  );

describe('useQueryVariablesFromParentView', () => {
  it('should compute the filter of the list the record was opened from', () => {
    const { result } = renderUseQueryVariablesFromParentView(
      PERSON_OPENED_FROM_LIST_RECORD_ID,
    );

    expect(result.current.filter).toEqual({
      companyId: { in: [COMPANY_RECORD_ID] },
    });
  });

  it('should not filter a record that was not opened from a list', () => {
    const { result } = renderUseQueryVariablesFromParentView(
      PERSON_OPENED_DIRECTLY_RECORD_ID,
    );

    expect(result.current.filter).toEqual({});
  });
});
