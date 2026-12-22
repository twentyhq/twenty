import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { ViewFilterOperand } from 'twenty-shared/types';

import { RecordComponentInstanceContextsWrapper } from '@/object-record/components/RecordComponentInstanceContextsWrapper';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { useSaveCurrentViewFiltersAndSorts } from '@/views/hooks/useSaveCurrentViewFiltersAndSorts';
import { viewSettingsRequestState } from '@/views/view-settings/states/viewSettingsRequestState';

const mockPersistViewFiltersAndSorts = jest.fn();
const mockSetViewDraftFiltersAndSorts = jest.fn();
const mockIsViewEditedInLayoutCustomization = jest.fn();
const mockEnterLayoutCustomizationModeOnViews = jest.fn();
const mockCreatePrivateViewCopy = jest.fn();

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

jest.mock(
  '@/views/view-draft/hooks/useIsViewEditedInLayoutCustomization',
  () => ({
    useIsViewEditedInLayoutCustomization: () => ({
      isViewEditedInLayoutCustomization: mockIsViewEditedInLayoutCustomization,
    }),
  }),
);

jest.mock('@/object-record/record-index/contexts/RecordIndexContext', () => ({
  useRecordIndexContextOrThrow: () => ({ recordIndexId: 'record-index' }),
}));

jest.mock('@/views/hooks/useChangeView', () => ({
  useChangeView: () => ({ changeView: jest.fn() }),
}));

jest.mock('@/views/view-settings/hooks/useCreatePrivateViewCopy', () => ({
  useCreatePrivateViewCopy: () => ({
    createPrivateViewCopy: mockCreatePrivateViewCopy,
  }),
}));

jest.mock('@/views/hooks/useCanPersistViewChanges', () => ({
  useCanPersistViewChanges: () => ({ canPersistChanges: true }),
}));

jest.mock('@/views/hooks/useGetCurrentViewOnly', () => ({
  useGetCurrentViewOnly: () => ({
    currentView: { id: 'view', name: 'Best leads', objectMetadataId: 'object' },
  }),
}));

jest.mock(
  '@/views/view-settings/hooks/useEnterLayoutCustomizationModeOnViews',
  () => ({
    useEnterLayoutCustomizationModeOnViews: () => ({
      enterLayoutCustomizationModeOnViews:
        mockEnterLayoutCustomizationModeOnViews,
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

const renderSaveHook = () => {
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

  return {
    store,
    result,
    getFilterIdsInBar: () => store.get(recordFiltersAtom).map(({ id }) => id),
  };
};

const saveView = async () => {
  const { result, getFilterIdsInBar } = renderSaveHook();

  await act(() => result.current.saveCurrentViewFilterAndSorts());

  return getFilterIdsInBar();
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
    {
      target: 'the server, even with its panel open',
      isEditedInLayoutCustomization: false,
      save: mockPersistViewFiltersAndSorts,
    },
    {
      target: 'the layout customization draft',
      isEditedInLayoutCustomization: true,
      save: mockSetViewDraftFiltersAndSorts,
    },
  ])(
    'skips empty filters and removes them from the bar when saving to $target',
    async ({ isEditedInLayoutCustomization, save }) => {
      mockIsViewEditedInLayoutCustomization.mockReturnValue(
        isEditedInLayoutCustomization,
      );

      const filterIdsInBar = await saveView();

      expect(getSavedFilterIds(save)).toEqual(['filled', 'empty-row']);
      expect(filterIdsInBar).toEqual(['filled', 'empty-row']);
    },
  );

  it('keeps the empty filter in the bar when the save fails', async () => {
    mockIsViewEditedInLayoutCustomization.mockReturnValue(false);
    mockPersistViewFiltersAndSorts.mockResolvedValue(false);

    expect(await saveView()).toEqual(['filled', 'empty', 'empty-row']);
  });

  it('saves the filters of the bar in a numbered copy', async () => {
    const { result } = renderSaveHook();

    await act(() => result.current.saveCurrentViewAsNewView());

    const { name, view } = mockCreatePrivateViewCopy.mock.calls[0][0];

    expect(name).toBe('Best leads 2');
    expect(view.viewFilters.map(({ id }: { id: string }) => id)).toEqual([
      'filled',
      'empty-row',
    ]);
  });

  it('carries the filters into the layout customization and opens the view settings', async () => {
    mockEnterLayoutCustomizationModeOnViews.mockResolvedValue(true);
    const { result, store } = renderSaveHook();

    await act(() => result.current.editCurrentViewWithFiltersAndSorts());

    expect(getSavedFilterIds(mockSetViewDraftFiltersAndSorts)).toEqual([
      'filled',
      'empty-row',
    ]);
    expect(store.get(viewSettingsRequestState.atom)).toEqual({
      viewId: 'view',
      shouldFocusName: false,
    });
  });
});
