import { addDateFilterEditToPageLayoutDraft } from '@/page-layout/dashboard-filters/utils/addDateFilterEditToPageLayoutDraft';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { type DraftPageLayoutDateFilterEdit } from '@/page-layout/types/DraftPageLayout';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';

export const useUpdateDraftDashboardDateFilter = (
  pageLayoutIdFromProps?: string,
) => {
  const setPageLayoutDraft = useSetAtomComponentState(
    pageLayoutDraftComponentState,
    pageLayoutIdFromProps,
  );

  const updateDraftDashboardDateFilter = ({
    filterId,
    edit,
  }: {
    filterId: string;
    edit: DraftPageLayoutDateFilterEdit;
  }) => {
    setPageLayoutDraft((draft) =>
      addDateFilterEditToPageLayoutDraft({ draft, filterId, edit }),
    );
  };

  return { updateDraftDashboardDateFilter };
};
