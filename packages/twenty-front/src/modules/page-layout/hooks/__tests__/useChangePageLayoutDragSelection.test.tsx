import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { type ReactNode } from 'react';
import { pageLayoutSelectedCellsComponentState } from '@/page-layout/states/pageLayoutSelectedCellsComponentState';
import {
  PageLayoutTestWrapper,
  PAGE_LAYOUT_TEST_INSTANCE_ID,
} from './PageLayoutTestWrapper';
import { useChangePageLayoutDragSelection } from '@/page-layout/hooks/useChangePageLayoutDragSelection';

describe('useChangePageLayoutDragSelection', () => {
  it('updates the selection on the rendered surface of a shared dashboard', () => {
    const store = createStore();
    const layout = {
      instanceId: 'sales',
      surfaceInstanceId: 'sales-second-pane',
    };
    const { result } = renderHook(useChangePageLayoutDragSelection, {
      wrapper: ({ children }) => (
        <Provider store={store}>
          <PageLayoutComponentInstanceContext.Provider value={layout}>
            {children}
          </PageLayoutComponentInstanceContext.Provider>
        </Provider>
      ),
    });

    act(() => result.current.changePageLayoutDragSelection('cell-1', true));

    expect(
      store.get(
        pageLayoutSelectedCellsComponentState.atomFamily({
          instanceId: layout.surfaceInstanceId,
        }),
      ),
    ).toEqual(new Set(['cell-1']));
    expect(
      store.get(
        pageLayoutSelectedCellsComponentState.atomFamily({
          instanceId: layout.instanceId,
        }),
      ),
    ).toEqual(new Set());
  });

  it('should add cell to selection when selected is true', () => {
    const store = createStore();
    store.set(
      pageLayoutSelectedCellsComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      new Set(['cell-1']),
    );

    const { result } = renderHook(
      () => ({
        changeDragSelection: useChangePageLayoutDragSelection(),
        selectedCells: useAtomComponentStateValue(
          pageLayoutSelectedCellsComponentState,
          PAGE_LAYOUT_TEST_INSTANCE_ID,
        ),
      }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <PageLayoutTestWrapper store={store}>
            {children}
          </PageLayoutTestWrapper>
        ),
      },
    );

    expect(result.current.selectedCells.size).toBe(1);
    expect(result.current.selectedCells.has('cell-2')).toBe(false);

    act(() => {
      result.current.changeDragSelection.changePageLayoutDragSelection(
        'cell-2',
        true,
      );
    });

    expect(result.current.selectedCells.size).toBe(2);
    expect(result.current.selectedCells.has('cell-1')).toBe(true);
    expect(result.current.selectedCells.has('cell-2')).toBe(true);
  });

  it('should remove cell from selection when selected is false', () => {
    const store = createStore();
    store.set(
      pageLayoutSelectedCellsComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      new Set(['cell-1', 'cell-2']),
    );

    const { result } = renderHook(
      () => ({
        changeDragSelection: useChangePageLayoutDragSelection(),
        selectedCells: useAtomComponentStateValue(
          pageLayoutSelectedCellsComponentState,
          PAGE_LAYOUT_TEST_INSTANCE_ID,
        ),
      }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <PageLayoutTestWrapper store={store}>
            {children}
          </PageLayoutTestWrapper>
        ),
      },
    );

    expect(result.current.selectedCells.size).toBe(2);
    expect(result.current.selectedCells.has('cell-2')).toBe(true);

    act(() => {
      result.current.changeDragSelection.changePageLayoutDragSelection(
        'cell-2',
        false,
      );
    });

    expect(result.current.selectedCells.size).toBe(1);
    expect(result.current.selectedCells.has('cell-1')).toBe(true);
    expect(result.current.selectedCells.has('cell-2')).toBe(false);
  });

  it('should handle adding same cell multiple times', () => {
    const { result } = renderHook(
      () => ({
        changeDragSelection: useChangePageLayoutDragSelection(),
        selectedCells: useAtomComponentStateValue(
          pageLayoutSelectedCellsComponentState,
          PAGE_LAYOUT_TEST_INSTANCE_ID,
        ),
      }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <PageLayoutTestWrapper>{children}</PageLayoutTestWrapper>
        ),
      },
    );

    act(() => {
      result.current.changeDragSelection.changePageLayoutDragSelection(
        'cell-1',
        true,
      );
    });
    expect(result.current.selectedCells.size).toBe(1);

    act(() => {
      result.current.changeDragSelection.changePageLayoutDragSelection(
        'cell-1',
        true,
      );
    });
    expect(result.current.selectedCells.size).toBe(1);
  });

  it('should handle removing non-existent cell', () => {
    const store = createStore();
    store.set(
      pageLayoutSelectedCellsComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
      }),
      new Set(['cell-1']),
    );

    const { result } = renderHook(
      () => ({
        changeDragSelection: useChangePageLayoutDragSelection(),
        selectedCells: useAtomComponentStateValue(
          pageLayoutSelectedCellsComponentState,
          PAGE_LAYOUT_TEST_INSTANCE_ID,
        ),
      }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <PageLayoutTestWrapper store={store}>
            {children}
          </PageLayoutTestWrapper>
        ),
      },
    );

    expect(result.current.selectedCells.size).toBe(1);

    act(() => {
      result.current.changeDragSelection.changePageLayoutDragSelection(
        'cell-99',
        false,
      );
    });

    expect(result.current.selectedCells.size).toBe(1);
    expect(result.current.selectedCells.has('cell-1')).toBe(true);
  });

  it('should return a function', () => {
    const { result } = renderHook(() => useChangePageLayoutDragSelection(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <PageLayoutTestWrapper>{children}</PageLayoutTestWrapper>
      ),
    });

    expect(typeof result.current.changePageLayoutDragSelection).toBe(
      'function',
    );
  });
});
