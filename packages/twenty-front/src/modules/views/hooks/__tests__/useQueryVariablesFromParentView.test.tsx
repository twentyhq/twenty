import { renderHook } from '@testing-library/react';

import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useQueryVariablesFromParentView } from '@/views/hooks/useQueryVariablesFromParentView';
import { ViewFilterOperand, ViewPresetFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const COMPANY_RECORD_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';

// The context store instance getJestMetadataAndApolloMocksWrapper binds, which the hook reads
const CONTEXT_STORE_INSTANCE_ID = 'instanceId';

const personObjectMetadataItem = getMockObjectMetadataItemOrThrow('person');
const companyObjectMetadataItem = getMockObjectMetadataItemOrThrow('company');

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

const PRESET_FILTERED_VIEW_ID = 'preset-filtered-view';

const renderUseQueryVariablesFromParentView = (
  objectMetadataItem: EnrichedObjectMetadataItem,
  parentViewId?: string,
) =>
  renderHook(() => useQueryVariablesFromParentView({ objectMetadataItem }), {
    wrapper: getJestMetadataAndApolloMocksWrapper({
      apolloMocks: [],
      onInitializeJotaiStore: (store) => {
        store.set(metadataStoreState.atomFamily('views'), {
          current: [
            {
              id: PRESET_FILTERED_VIEW_ID,
              objectMetadataId: personObjectMetadataItem.id,
              isActive: true,
              presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
            },
          ],
          draft: [],
          status: 'up-to-date',
        });
        store.set(
          contextStoreRecordShowParentViewComponentState.atomFamily({
            instanceId: CONTEXT_STORE_INSTANCE_ID,
          }),
          {
            parentViewId,
            parentViewComponentId: 'record-index-people',
            parentViewObjectNameSingular: personObjectMetadataItem.nameSingular,
            parentViewFilterGroups: [],
            parentViewFilters: [companyRecordFilter],
            parentViewSorts: [],
          },
        );
      },
    }),
  });

describe('useQueryVariablesFromParentView', () => {
  it('should compute the filter when the parent view targets the same object', () => {
    const { result } = renderUseQueryVariablesFromParentView(
      personObjectMetadataItem,
    );

    expect(result.current.filter).toEqual({
      companyId: { in: [COMPANY_RECORD_ID] },
    });
  });

  it('should apply the preset filter of the parent view', () => {
    const { result } = renderUseQueryVariablesFromParentView(
      personObjectMetadataItem,
      PRESET_FILTERED_VIEW_ID,
    );

    expect(result.current.filter).toEqual({
      and: [
        { companyId: { in: [COMPANY_RECORD_ID] } },
        {
          or: [
            { channelArchivedAt: { is: 'NULL' } },
            { channelArchivedAt: { ltField: 'lastActivityAt' } },
          ],
        },
      ],
    });
  });

  it('should ignore the parent view when it targets another object', () => {
    const { result } = renderUseQueryVariablesFromParentView(
      companyObjectMetadataItem,
    );

    expect(result.current.filter).toEqual({});
  });
});
