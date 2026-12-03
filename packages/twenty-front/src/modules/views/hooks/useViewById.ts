import { useIsMetadataItemFullyLoaded } from '@/metadata-store/hooks/useIsMetadataItemFullyLoaded';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { isDefined } from 'twenty-shared/utils';

export const useViewById = (viewId: string | null) => {
  const view = useAtomFamilySelectorValue(viewFromViewIdFamilySelector, {
    viewId: viewId ?? '',
  });

  const isViewFullyLoaded = useIsMetadataItemFullyLoaded({
    metadataEntityKey: 'views',
    id: viewId,
  });

  return {
    view: viewId ? view : undefined,
    isViewLoading: isDefined(view) && !isViewFullyLoaded,
  };
};
