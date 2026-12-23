import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { ViewFilterOperand } from 'twenty-shared/types';

import { RecordComponentInstanceContextsWrapper } from '@/object-record/components/RecordComponentInstanceContextsWrapper';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { useSaveCurrentViewFiltersAndSorts } from '@/views/hooks/useSaveCurrentViewFiltersAndSorts';

const mockPersistViewFiltersAndSorts = jest.fn();
const mockSetViewDraftFiltersAndSorts = jest.fn();
const mockGetViewPersistTarget = jest.fn();

jest.mock('@/views/hooks/usePersistViewFiltersAndSorts', () => ({
  usePersistViewFiltersAndSorts: () => ({
    persistViewFiltersAndSorts: mockPersistViewFiltersAndSorts,
  }),
}));

jest.mock('@/views/view-draft/hooks/useUpdateViewDraft', () => ({
  useUpdateViewDraft: () => ({
    setViewDraftFiltersAndSorts: mockSetViewDraftFiltersAndSorts,
  }),
}));

jest.mock('@/views/view-draft/hooks/useGetViewPersistTarget', () => ({
  useGetViewPersistTarget: () => ({
    getViewPersistTarget: mockGetViewPersistTarget,
  }),
}));

jest.mock('@/views/hooks/useCanPersistViewChanges', () => ({
  useCanPersistViewChanges: () => ({ canPersistChanges: true }),
}));

jest.mock('@/views/hooks/useGetCurrentViewOnly', () => ({
  useGetCurrentViewOnly: () => ({ currentView: { id: 'view' } }),
}));

jest.mock(
  '@/views/view-settings/hooks/useEnterLayoutCustomizationModeOnViews',
  () => ({
    useEnterLayoutCustomizationModeOnViews: () => ({
      enterLayoutCustomizationModeOnViews: jest.fn(),
    }),
  }),
);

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

const updateView = async () => {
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

const getSavedFilterIds = (save: jest.Mock) =>
  save.mock.calls[0][0].filtersAndSorts.viewFilters.map(
    ({ id }: { id: string }) => id,
  );

describe('useSaveCurrentViewFiltersAndSorts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPersistViewFiltersAndSorts.mockResolvedValue(true);
  });

  it.each([
    { target: 'api', save: mockPersistViewFiltersAndSorts },
    { target: 'viewDraft', save: mockSetViewDraftFiltersAndSorts },
  ])(
    'skips empty filters and removes them from the bar when saving to $target',
    async ({ target, save }) => {
      mockGetViewPersistTarget.mockReturnValue({ target });

      const filterIdsInBar = await updateView();

      expect(getSavedFilterIds(save)).toEqual(['filled', 'empty-row']);
      expect(filterIdsInBar).toEqual(['filled', 'empty-row']);
    },
  );

  it('keeps the empty filter in the bar when the save fails', async () => {
    mockGetViewPersistTarget.mockReturnValue({ target: 'api' });
    mockPersistViewFiltersAndSorts.mockResolvedValue(false);

    expect(await updateView()).toEqual(['filled', 'empty', 'empty-row']);
  });
});
