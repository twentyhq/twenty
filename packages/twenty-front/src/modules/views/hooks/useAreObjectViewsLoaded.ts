import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { areObjectViewsLoadedFamilySelector } from '@/views/states/selectors/areObjectViewsLoadedFamilySelector';
import { isNonEmptyString } from '@sniptt/guards';

export const useAreObjectViewsLoaded = (
  objectMetadataId: string | null | undefined,
) => {
  const areObjectViewsLoaded = useAtomFamilySelectorValue(
    areObjectViewsLoadedFamilySelector,
    objectMetadataId ?? '',
  );

  return isNonEmptyString(objectMetadataId) && areObjectViewsLoaded;
};
