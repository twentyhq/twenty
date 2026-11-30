import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAreObjectViewsLoaded } from '@/views/hooks/useAreObjectViewsLoaded';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { isDefined } from 'twenty-shared/utils';

export const useViewById = (viewId: string | null) => {
  const view = useAtomFamilySelectorValue(viewFromViewIdFamilySelector, {
    viewId: viewId ?? '',
  });

  const areObjectViewsLoaded = useAreObjectViewsLoaded([
    view?.objectMetadataId,
  ]);

  return {
    view: viewId ? view : undefined,
    isViewLoading: isDefined(view) && !areObjectViewsLoaded,
  };
};
