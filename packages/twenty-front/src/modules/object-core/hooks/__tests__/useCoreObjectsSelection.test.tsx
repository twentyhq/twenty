import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';

import { EMPTY_CORE_OBJECTS_SELECTION } from '@/object-core/constants/EmptyCoreObjectsSelection';
import { useCoreObjectsSelection } from '@/object-core/hooks/useCoreObjectsSelection';
import { coreWorkflowsFilterSettingsState } from '@/object-core/workflows/states/coreWorkflowsFilterSettingsState';
import { coreWorkflowsSelectionState } from '@/object-core/workflows/states/coreWorkflowsSelectionState';
import { type CoreWorkflow } from '@/object-core/workflows/types/CoreWorkflow';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';

type CoreWorkflowRow = Pick<CoreWorkflow, 'id' | 'workspaceWorkflowId'>;

const coreWorkflows: CoreWorkflowRow[] = [
  { id: 'core-1', workspaceWorkflowId: 'workspace-1' },
  { id: 'core-2', workspaceWorkflowId: 'workspace-2' },
  { id: 'core-3', workspaceWorkflowId: null },
];

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <JotaiProvider store={jotaiStore}>{children}</JotaiProvider>
);

const renderSelection = () =>
  renderHook(
    (props: { items: CoreWorkflowRow[] }) =>
      useCoreObjectsSelection({
        ...props,
        selectionState: coreWorkflowsSelectionState,
        filterSettingsState: coreWorkflowsFilterSettingsState,
      }),
    { wrapper: Wrapper, initialProps: { items: coreWorkflows } },
  );

describe('useCoreObjectsSelection', () => {
  beforeEach(() => {
    jotaiStore.set(
      coreWorkflowsSelectionState.atom,
      EMPTY_CORE_OBJECTS_SELECTION,
    );
    jotaiStore.set(coreWorkflowsFilterSettingsState.atom, {});
  });

  it('should expose the selected rows through the shared selection state', () => {
    const { result } = renderSelection();

    act(() => {
      result.current.toggleRow('core-1');
    });

    expect(result.current.selectedRowIds).toEqual(['core-1']);
    expect(jotaiStore.get(coreWorkflowsSelectionState.atom).rowIds).toEqual([
      'core-1',
    ]);
  });

  it('should reset the selection when the page unmounts', () => {
    const { result, unmount } = renderSelection();

    act(() => {
      result.current.toggleRow('core-1');
    });

    unmount();

    expect(jotaiStore.get(coreWorkflowsSelectionState.atom)).toEqual(
      EMPTY_CORE_OBJECTS_SELECTION,
    );
  });

  it('selects a core workflow without a workspace mirror ID', () => {
    const { result } = renderSelection();
    act(() => result.current.toggleRow('core-3'));
    expect(result.current.selectedRowIds).toEqual(['core-3']);
  });

  it('preserves selected records that are not in the currently loaded page', () => {
    const { result, rerender } = renderSelection();
    act(() => result.current.toggleRow('core-1'));
    rerender({ items: coreWorkflows.slice(1) });
    expect(result.current.selectedRowIds).toEqual([]);
    expect(result.current.selectedRowCount).toBe(1);
    expect(jotaiStore.get(coreWorkflowsSelectionState.atom).rowIds).toEqual([
      'core-1',
    ]);

    act(() => result.current.toggleRow('core-2'));

    expect(jotaiStore.get(coreWorkflowsSelectionState.atom).rowIds).toEqual([
      'core-1',
      'core-2',
    ]);
  });

  it('should drop the selection when the filter settings change', () => {
    const { result } = renderSelection();

    act(() => {
      result.current.toggleRow('core-1');
    });

    expect(result.current.selectedRowIds).toEqual(['core-1']);

    act(() => {
      jotaiStore.set(coreWorkflowsFilterSettingsState.atom, {
        stepFilters: [],
      });
    });

    expect(result.current.selectedRowIds).toEqual([]);
  });

  it('keeps the selected workflows stable across renders', () => {
    const { result, rerender } = renderSelection();

    act(() => result.current.toggleRow('core-2'));

    const selectedItems = result.current.selectedItems;

    rerender({ items: coreWorkflows });

    expect(selectedItems).toEqual([coreWorkflows[1]]);
    expect(result.current.selectedItems).toBe(selectedItems);
  });

  it('should deselect a row that is toggled twice', () => {
    const { result } = renderSelection();

    act(() => {
      result.current.toggleRow('core-1');
    });
    act(() => {
      result.current.toggleRow('core-1');
    });

    expect(result.current.selectedRowIds).toEqual([]);
  });
});
