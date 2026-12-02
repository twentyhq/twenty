import { usePageLayoutSurfaceInstanceId } from '@/page-layout/hooks/usePageLayoutSurfaceInstanceId';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { pageLayoutSelectedCellsComponentState } from '@/page-layout/states/pageLayoutSelectedCellsComponentState';

export const useStartPageLayoutDragSelection = () => {
  const surfaceInstanceId = usePageLayoutSurfaceInstanceId();

  const pageLayoutSelectedCellsState = useAtomComponentStateCallbackState(
    pageLayoutSelectedCellsComponentState,
    surfaceInstanceId,
  );

  const store = useStore();

  const startPageLayoutDragSelection = useCallback(() => {
    store.set(pageLayoutSelectedCellsState, new Set());
  }, [pageLayoutSelectedCellsState, store]);

  return { startPageLayoutDragSelection };
};
