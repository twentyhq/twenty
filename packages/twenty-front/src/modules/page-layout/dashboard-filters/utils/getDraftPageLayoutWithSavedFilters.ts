import { type DraftPageLayout } from '@/page-layout/types/DraftPageLayout';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const getDraftPageLayoutWithSavedFilters = ({
  draft,
  savedFilters,
  sentDateFilterEdits,
}: {
  draft: DraftPageLayout;
  savedFilters: DraftPageLayout['filters'];
  sentDateFilterEdits: DraftPageLayout['dateFilterEdits'];
}): DraftPageLayout => {
  const { dateFilterEdits, ...draftWithoutDateFilterEdits } = draft;

  const dateFilterEditsMadeDuringSave = Object.entries(
    dateFilterEdits ?? {},
  ).filter(([filterId, edit]) => sentDateFilterEdits?.[filterId] !== edit);

  return {
    ...draftWithoutDateFilterEdits,
    filters: savedFilters,
    ...(isNonEmptyArray(dateFilterEditsMadeDuringSave)
      ? { dateFilterEdits: Object.fromEntries(dateFilterEditsMadeDuringSave) }
      : {}),
  };
};
