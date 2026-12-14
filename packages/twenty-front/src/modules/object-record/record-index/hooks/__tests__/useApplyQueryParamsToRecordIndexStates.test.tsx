import { act, renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { useApplyQueryParamsToRecordIndexStates } from '@/object-record/record-index/hooks/useApplyQueryParamsToRecordIndexStates';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { getJestMetadataAndApolloMocksAndCommandMenuWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksAndCommandMenuWrapper';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const RECORD_INDEX_ID = 'recordIndexId';

const companyObjectMetadataItem = getTestEnrichedObjectMetadataItemsMock().find(
  (item) => item.nameSingular === 'company',
);

if (!isDefined(companyObjectMetadataItem)) {
  throw new Error('Missing company object metadata mock');
}

const renderUseApplyQueryParamsToRecordIndexStates = (url: string) => {
  const MetadataWrapper = getJestMetadataAndApolloMocksAndCommandMenuWrapper({
    apolloMocks: [],
    componentInstanceId: RECORD_INDEX_ID,
    contextStoreCurrentObjectMetadataNameSingular: 'company',
  });

  return renderHook(
    () => ({
      ...useApplyQueryParamsToRecordIndexStates(),
      search: useLocation().search,
      currentRecordSorts: useAtomComponentStateValue(
        currentRecordSortsComponentState,
        RECORD_INDEX_ID,
      ),
      currentRecordFilters: useAtomComponentStateValue(
        currentRecordFiltersComponentState,
        RECORD_INDEX_ID,
      ),
    }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={[url]}>
          <Routes>
            <Route
              path="/objects/:objectNamePlural"
              element={<MetadataWrapper>{children}</MetadataWrapper>}
            />
          </Routes>
        </MemoryRouter>
      ),
    },
  );
};

describe('useApplyQueryParamsToRecordIndexStates', () => {
  it('should apply URL sorts and filters, then remove them from the URL', () => {
    const { result } = renderUseApplyQueryParamsToRecordIndexStates(
      '/objects/companies?sort[name]=DESC&filter[name][CONTAINS]=goo&viewId=view-id',
    );

    expect(result.current.hasRecordIndexQueryParams).toBe(true);

    act(() => {
      result.current.applyQueryParamsToRecordIndexStates(
        companyObjectMetadataItem.id,
      );
    });

    expect(result.current.currentRecordSorts).toEqual([
      expect.objectContaining({ direction: 'DESC' }),
    ]);
    expect(result.current.currentRecordFilters).toEqual([
      expect.objectContaining({ operand: 'CONTAINS', value: 'goo' }),
    ]);
    expect(result.current.search).toBe('?viewId=view-id');
  });

  it('should leave state and URL alone when the URL targets another object', () => {
    const { result } = renderUseApplyQueryParamsToRecordIndexStates(
      '/objects/companies?sort[name]=DESC',
    );

    act(() => {
      result.current.applyQueryParamsToRecordIndexStates('another-object-id');
    });

    expect(result.current.currentRecordSorts).toEqual([]);
    expect(result.current.search).toBe('?sort[name]=DESC');
  });
});
