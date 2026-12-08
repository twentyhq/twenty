import { type DraftPageLayoutFilter } from '@/page-layout/dashboard-filters/types/DraftPageLayoutFilter';
import { getDraftPageLayoutFilter } from '@/page-layout/dashboard-filters/utils/getDraftPageLayoutFilter';
import { type DraftPageLayout } from '@/page-layout/types/DraftPageLayout';
import { isNonEmptyString } from '@sniptt/guards';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { PageLayoutFilterType } from '~/generated-metadata/graphql';

export const getDraftPageLayoutFilters = (
  draft: Pick<DraftPageLayout, 'filters' | 'dateFilterEdits' | 'tabs'>,
): DraftPageLayoutFilter[] => {
  const savedFilters = draft.filters ?? [];
  const edits = draft.dateFilterEdits ?? {};
  const activeWidgets = draft.tabs
    .filter(({ isActive }) => isActive)
    .flatMap(({ widgets }) => widgets.filter(({ isActive }) => isActive));
  const savedFilterIds = new Set(savedFilters.map(({ id }) => id));
  const lastSavedPosition = Math.max(
    -1,
    ...savedFilters.map(({ position }) => position),
  );

  const savedDraftFilters = savedFilters
    .filter(({ id }) => !edits[id]?.isDeleted)
    .map((filter) =>
      getDraftPageLayoutFilter({
        filter,
        edit: edits[filter.id],
        activeWidgets,
      }),
    );

  const createdDraftFilters = Object.entries(edits)
    .flatMap(([id, edit]) => {
      const label = edit.label?.trim();

      if (
        savedFilterIds.has(id) ||
        edit.isDeleted ||
        !isNonEmptyString(label)
      ) {
        return [];
      }

      return [
        getDraftPageLayoutFilter({
          filter: {
            id,
            label,
            type: PageLayoutFilterType.DATE,
            position: lastSavedPosition,
            bindings: [],
          },
          edit,
          activeWidgets,
        }),
      ];
    })
    .filter(({ bindings }) => isNonEmptyArray(bindings))
    .map((createdDraftFilter, index) => ({
      ...createdDraftFilter,
      input: {
        ...createdDraftFilter.input,
        position: lastSavedPosition + index + 1,
      },
    }));

  return [...savedDraftFilters, ...createdDraftFilters];
};
