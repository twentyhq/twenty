import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useCallback } from 'react';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const useUpdateDraftDashboardDateFilter = () => {
  const setPageLayoutDraft = useSetAtomComponentState(
    pageLayoutDraftComponentState,
  );

  const updateDraftDashboardDateFilter = useCallback(
    ({
      filterId,
      edit,
    }: {
      filterId: string;
      edit: Pick<PageLayoutFilter, 'defaultValue'>;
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
