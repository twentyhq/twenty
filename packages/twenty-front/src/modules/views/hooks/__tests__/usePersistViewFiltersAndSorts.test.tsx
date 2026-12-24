import { act, renderHook } from '@testing-library/react';
import { ViewFilterOperand } from 'twenty-shared/types';

import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { usePersistViewFiltersAndSorts } from '@/views/hooks/usePersistViewFiltersAndSorts';
import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';
import { type View } from '@/views/types/View';
import { type ViewFilter } from '@/views/types/ViewFilter';
import { UpdateViewFilterDocument } from '~/generated-metadata/graphql';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { mockedViews } from '~/testing/mock-data/generated/metadata/views/mock-views-data';
import { setTestViewsInMetadataStore } from '~/testing/utils/setTestViewsInMetadataStore';

const savedViewFilter: ViewFilter = {
  id: 'filter',
  fieldMetadataId: 'city',
  operand: ViewFilterOperand.CONTAINS,
  value: 'Paris',
  viewFilterGroupId: null,
  positionInViewFilterGroup: null,
  subFieldName: null,
  relationTargetFieldMetadataId: null,
};

const view: View = {
  ...mockedViews[0],
  viewFilters: [savedViewFilter],
  viewFilterGroups: [],
  viewSorts: [],
  anyFieldFilterValue: null,
};

describe('usePersistViewFiltersAndSorts', () => {
  it('saves the new field of a filter whose field changed', async () => {
    const { id, ...update } = {
      ...savedViewFilter,
      fieldMetadataId: 'name',
      value: 'Twenty',
    };
    const sentVariables: unknown[] = [];

    const { result } = renderHook(
      () => ({
        ...usePersistViewFiltersAndSorts(),
        views: useAtomStateValue(persistedViewsSelector),
      }),
      {
        wrapper: getJestMetadataAndApolloMocksWrapper({
          apolloMocks: [
            {
              request: {
                query: UpdateViewFilterDocument,
                variables: (variables) => {
                  sentVariables.push(variables);
                  return true;
                },
              },
              result: {
                data: {
                  updateViewFilter: {
                    __typename: 'ViewFilter',
                    id,
                    ...update,
                    viewId: view.id,
                    isActive: true,
                    createdAt: '2026-12-23T00:00:00.000Z',
                    updatedAt: '2026-12-23T00:00:00.000Z',
                  },
                },
              },
            },
          ],
          onInitializeJotaiStore: (store) =>
            setTestViewsInMetadataStore(store, [view]),
        }),
      },
    );

    await act(async () => {
      expect(
        await result.current.persistViewFiltersAndSorts({
          view,
          filtersAndSorts: {
            ...view,
            viewFilters: [{ id, ...update }],
            viewFilterGroups: [],
          },
        }),
      ).toBe(true);
    });

    expect(sentVariables).toEqual([{ input: { id, update } }]);
    expect(result.current.views[0].viewFilters).toEqual([
      expect.objectContaining({
        id,
        fieldMetadataId: 'name',
        value: 'Twenty',
      }),
    ]);
  });
});
