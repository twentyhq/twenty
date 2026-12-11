import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useCallback } from 'react';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const useUpdateDraftDashboardDateFilter = (
  pageLayoutIdFromProps?: string,
) => {
  const setPageLayoutDraft = useSetAtomComponentState(
    pageLayoutDraftComponentState,
    pageLayoutIdFromProps,
  );

  const updateDraftDashboardDateFilter = useCallback(
    ({
      filterId,
      edit,
    }: {
      filterId: string;
      edit: Partial<Pick<PageLayoutFilter, 'defaultValue' | 'label'>>;
    }) => {
      setPageLayoutDraft((draft) => ({
        ...draft,
        filters: draft.filters?.map((filter) =>
          filter.id === filterId ? { ...filter, ...edit } : filter,
        ),
      }));
    },
    [setPageLayoutDraft],
  );

  return { updateDraftDashboardDateFilter };
};
