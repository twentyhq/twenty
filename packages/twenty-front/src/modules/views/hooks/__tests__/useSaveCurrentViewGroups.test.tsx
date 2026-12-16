import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { useSaveCurrentViewGroups } from '@/views/hooks/useSaveCurrentViewGroups';
import { type ViewGroup } from '@/views/types/ViewGroup';
import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

const performViewGroupApiUpdateMock = jest.fn();

jest.mock('@/views/hooks/internal/usePerformViewGroupApiPersist', () => ({
  usePerformViewGroupApiPersist: () => ({
    performViewGroupApiUpdate: performViewGroupApiUpdateMock,
  }),
}));

jest.mock('@/views/hooks/useCanPersistViewChanges', () => ({
  useCanPersistViewChanges: () => ({ canPersistChanges: true }),
}));

const mockGetViewFromState = jest.fn();

jest.mock('@/views/hooks/useGetViewFromState', () => ({
  useGetViewFromState: () => ({ getViewFromState: mockGetViewFromState }),
}));

const VIEW_ID = 'view-id';

const CONTEXT_STORE_INSTANCE_ID = 'context-store-instance-id';

const visibleViewGroup: ViewGroup = {
  id: 'view-group-id',
  fieldValue: 'NEW',
  isVisible: true,
  position: 0,
};

const hiddenViewGroup: ViewGroup = { ...visibleViewGroup, isVisible: false };

const renderUseSaveCurrentViewGroups = () => {
  const store = createStore();
  store.set(
    contextStoreCurrentViewIdComponentState.atomFamily({
      instanceId: CONTEXT_STORE_INSTANCE_ID,
    }),
    VIEW_ID,
  );

  const { result } = renderHook(() => useSaveCurrentViewGroups(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <JotaiProvider store={store}>
        <ContextStoreComponentInstanceContext.Provider
          value={{ instanceId: CONTEXT_STORE_INSTANCE_ID }}
        >
          {children}
        </ContextStoreComponentInstanceContext.Provider>
      </JotaiProvider>
    ),
  });

  return result;
};

describe('useSaveCurrentViewGroups', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    performViewGroupApiUpdateMock.mockResolvedValue({ status: 'successful' });
    mockGetViewFromState.mockReturnValue({
      id: VIEW_ID,
      mainGroupByFieldMetadataId: 'stage-field',
      viewGroups: [visibleViewGroup],
    });
  });

  it('shows a group again when it is shown while hiding it is still saving', async () => {
    let resolveHideUpdate: (value: { status: string }) => void = () => {};

    performViewGroupApiUpdateMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveHideUpdate = resolve;
        }),
    );

    const result = renderUseSaveCurrentViewGroups();

    await act(async () => {
      const hideSave = result.current.saveViewGroup(hiddenViewGroup);
      const showSave = result.current.saveViewGroup(visibleViewGroup);

      await Promise.resolve();

      mockGetViewFromState.mockReturnValue({
        id: VIEW_ID,
        mainGroupByFieldMetadataId: 'stage-field',
        viewGroups: [hiddenViewGroup],
      });
      resolveHideUpdate({ status: 'successful' });

      await Promise.all([hideSave, showSave]);
    });

    expect(performViewGroupApiUpdateMock).toHaveBeenCalledTimes(2);
    expect(performViewGroupApiUpdateMock).toHaveBeenLastCalledWith({
      inputs: [
        {
          id: visibleViewGroup.id,
          update: expect.objectContaining({ isVisible: true }),
        },
      ],
    });
  });

  it('rejects reordering groups of a view that is not grouped', async () => {
    mockGetViewFromState.mockReturnValue({
      id: VIEW_ID,
      mainGroupByFieldMetadataId: null,
      viewGroups: [visibleViewGroup],
    });

    const result = renderUseSaveCurrentViewGroups();

    await expect(
      act(() => result.current.saveViewGroups([visibleViewGroup])),
    ).rejects.toThrow('mainGroupByFieldMetadataId is required');
  });
});
