import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { type DraftPageLayoutDateFilterEdit } from '@/page-layout/types/DraftPageLayout';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';

export const useUpdateDraftDashboardDateFilter = (pageLayoutId: string) => {
  const setPageLayoutDraft = useSetAtomComponentState(
    pageLayoutDraftComponentState,
    pageLayoutId,
  );

  const updateDraftDashboardDateFilter = (
    filterId: string,
    edit: DraftPageLayoutDateFilterEdit,
  ) => {
    setPageLayoutDraft((draft) => {
      const previousEdit = draft.dateFilterEdits?.[filterId];

      return {
        ...draft,
        dateFilterEdits: {
          ...draft.dateFilterEdits,
          [filterId]: {
            ...previousEdit,
            ...edit,
            widgetBindings: {
              ...previousEdit?.widgetBindings,
              ...edit.widgetBindings,
            },
          },
        },
      };
    });
  };

  return { updateDraftDashboardDateFilter };
};
