import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useCallback } from 'react';

export const useDeleteDraftDashboardDateFilter = (
  pageLayoutIdFromProps?: string,
) => {
  const setPageLayoutDraft = useSetAtomComponentState(
    pageLayoutDraftComponentState,
    pageLayoutIdFromProps,
  );
  const { closeSidePanelMenu } = useSidePanelMenu();

  const deleteDraftDashboardDateFilter = useCallback(
    (filterId: string) => {
      closeSidePanelMenu();
      setPageLayoutDraft((draft) => ({
        ...draft,
        filters: draft.filters?.filter(({ id }) => id !== filterId),
      }));
    },
    [closeSidePanelMenu, setPageLayoutDraft],
  );

  return { deleteDraftDashboardDateFilter };
};
