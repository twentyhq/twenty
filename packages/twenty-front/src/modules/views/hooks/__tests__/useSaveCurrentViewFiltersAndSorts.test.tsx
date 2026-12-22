import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { ViewFilterOperand } from 'twenty-shared/types';

import { RecordComponentInstanceContextsWrapper } from '@/object-record/components/RecordComponentInstanceContextsWrapper';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { useSaveCurrentViewFiltersAndSorts } from '@/views/hooks/useSaveCurrentViewFiltersAndSorts';

const mockPersistViewFiltersAndSorts = jest.fn();

jest.mock('@/views/hooks/usePersistViewFiltersAndSorts', () => ({
  usePersistViewFiltersAndSorts: () => ({
    persistViewFiltersAndSorts: mockPersistViewFiltersAndSorts,
  }),
}));

jest.mock('@/object-record/record-index/contexts/RecordIndexContext', () => ({
  useRecordIndexContextOrThrow: () => ({ recordIndexId: 'record-index' }),
}));

jest.mock('@/views/hooks/useCanPersistViewChanges', () => ({
  useCanPersistViewChanges: () => ({ canPersistChanges: true }),
}));

jest.mock('@/views/hooks/useGetCurrentViewOnly', () => ({
  useGetCurrentViewOnly: () => ({ currentView: { id: 'view' } }),
}));

const INSTANCE_ID = 'record-index';

const buildRecordFilter = (
  id: string,
  overrides: Partial<RecordFilter> = {},
): RecordFilter => ({
  id,
  fieldMetadataId: `field-of-${id}`,
  type: 'TEXT',
  label: id,
  operand: ViewFilterOperand.CONTAINS,
  value: '',
  displayValue: '',
  ...overrides,
});

const filledFilter = buildRecordFilter('filled', { value: 'Paris' });
const emptyFilter = buildRecordFilter('empty');
const emptyAdvancedFilterRow = buildRecordFilter('empty-row', {
  recordFilterGroupId: 'group',
});

const saveView = async () => {
  const store = createStore();
  const recordFiltersAtom = currentRecordFiltersComponentState.atomFamily({
    instanceId: INSTANCE_ID,
  });
  store.set(recordFiltersAtom, [
    filledFilter,
    emptyFilter,
    emptyAdvancedFilterRow,
  ]);

  const { result } = renderHook(() => useSaveCurrentViewFiltersAndSorts(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <JotaiProvider store={store}>
        <RecordComponentInstanceContextsWrapper
          componentInstanceId={INSTANCE_ID}
        >
          {children}
        </RecordComponentInstanceContextsWrapper>
      </JotaiProvider>
    ),
  });

  await act(() => result.current.saveCurrentViewFilterAndSorts());

  return store.get(recordFiltersAtom).map(({ id }) => id);
};

describe('useSaveCurrentViewFiltersAndSorts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPersistViewFiltersAndSorts.mockResolvedValue(true);
  });

  it('skips empty filters and removes them from the bar', async () => {
    const filterIdsInBar = await saveView();

    const { viewFilters } =
      mockPersistViewFiltersAndSorts.mock.calls[0][0].filtersAndSorts;

    expect(viewFilters.map(({ id }: { id: string }) => id)).toEqual([
      'filled',
      'empty-row',
    ]);
    expect(filterIdsInBar).toEqual(['filled', 'empty-row']);
  });

  it('keeps the empty filter in the bar when the save fails', async () => {
    mockPersistViewFiltersAndSorts.mockResolvedValue(false);

    expect(await saveView()).toEqual(['filled', 'empty', 'empty-row']);
  });
});
