import {
  type DraftPageLayout,
  type DraftPageLayoutDateFilterEdit,
} from '@/page-layout/types/DraftPageLayout';

export const addDateFilterEditToPageLayoutDraft = ({
  draft,
  filterId,
  edit,
}: {
  draft: DraftPageLayout;
  filterId: string;
  edit: DraftPageLayoutDateFilterEdit;
}): DraftPageLayout => {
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
};
