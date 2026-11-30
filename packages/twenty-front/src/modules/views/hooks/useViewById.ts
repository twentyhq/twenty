import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useEnsureObjectViewsLoaded } from '@/views/hooks/useEnsureObjectViewsLoaded';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { isDefined } from 'twenty-shared/utils';

export const useViewById = (viewId: string | null) => {
  const view = useAtomFamilySelectorValue(viewFromViewIdFamilySelector, {
    viewId: viewId ?? '',
  });

  const { areObjectViewsLoaded } = useEnsureObjectViewsLoaded([
    view?.objectMetadataId,
  ]);

  return {
    view: viewId ? view : undefined,
    isViewLoading: isDefined(view) && !areObjectViewsLoaded,
  };
};
