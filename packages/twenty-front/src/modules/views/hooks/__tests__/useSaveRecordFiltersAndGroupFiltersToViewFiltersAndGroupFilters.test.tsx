import { renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { ViewFilterOperand } from 'twenty-shared/types';

import { RecordFilterGroupsComponentInstanceContext } from '@/object-record/record-filter-group/states/context/RecordFilterGroupsComponentInstanceContext';
import { RecordFiltersComponentInstanceContext } from '@/object-record/record-filter/states/context/RecordFiltersComponentInstanceContext';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useSaveRecordFiltersAndGroupFiltersToViewFiltersAndGroupFilters } from '@/views/hooks/useSaveRecordFiltersAndGroupFiltersToViewFiltersAndGroupFilters';

const mockSavedViewFilter = {
  id: 'filter-id',
  fieldMetadataId: 'job-title-field-id',
  operand: ViewFilterOperand.CONTAINS,
  value: 'engineer',
};

const mockUpdateViewFilters = jest
  .fn()
  .mockResolvedValue({ status: 'successful' });
const mockSucceed = jest.fn().mockResolvedValue({ status: 'successful' });

jest.mock('@/views/hooks/useGetCurrentViewOnly', () => ({
  useGetCurrentViewOnly: () => ({
    currentView: { id: 'view-id', viewFilters: [mockSavedViewFilter] },
  }),
}));

jest.mock('@/views/hooks/useCanPersistViewChanges', () => ({
  useCanPersistViewChanges: () => ({ canPersistChanges: true }),
}));

jest.mock('@/views/hooks/internal/usePerformViewFilterApiPersist', () => ({
  usePerformViewFilterApiPersist: () => ({
    performViewFilterApiCreate: mockSucceed,
    performViewFilterApiUpdate: mockUpdateViewFilters,
    performViewFilterApiDestroy: mockSucceed,
  }),
}));

jest.mock('@/views/hooks/internal/usePerformViewFilterGroupApiPersist', () => ({
  usePerformViewFilterGroupApiPersist: () => ({
    performViewFilterGroupApiCreate: mockSucceed,
    performViewFilterGroupApiUpdate: mockSucceed,
    performViewFilterGroupApiDestroy: mockSucceed,
  }),
}));

describe('useSaveRecordFiltersAndGroupFiltersToViewFiltersAndGroupFilters', () => {
  it('saves the new field of a filter that keeps its id', async () => {
    const store = createStore();
    const instance = { instanceId: 'test' };

    store.set(currentRecordFiltersComponentState.atomFamily(instance), [
      {
        ...mockSavedViewFilter,
        fieldMetadataId: 'emails-field-id',
        value: 'mark',
        displayValue: 'mark',
        label: 'Emails',
        type: 'EMAILS',
      },
    ]);

    const { result } = renderHook(
      () => useSaveRecordFiltersAndGroupFiltersToViewFiltersAndGroupFilters(),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <JotaiProvider store={store}>
            <RecordFiltersComponentInstanceContext.Provider value={instance}>
              <RecordFilterGroupsComponentInstanceContext.Provider
                value={instance}
              >
                {children}
              </RecordFilterGroupsComponentInstanceContext.Provider>
            </RecordFiltersComponentInstanceContext.Provider>
          </JotaiProvider>
        ),
      },
    );

    await result.current.saveRecordFiltersAndGroupFiltersToViewFiltersAndGroupFilters();

    expect(mockUpdateViewFilters).toHaveBeenCalledWith([
      {
        input: {
          id: 'filter-id',
          update: expect.objectContaining({
            fieldMetadataId: 'emails-field-id',
            value: 'mark',
          }),
        },
      },
    ]);
  });
});
