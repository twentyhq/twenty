import { fullyLoadedOneToManyParentIdsFamilySelector } from '@/metadata-store/states/fullyLoadedOneToManyParentIdsFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { isNonEmptyString } from '@sniptt/guards';

export const useAreObjectViewsLoaded = (
  objectMetadataId: string | null | undefined,
) => {
  const loadedObjectMetadataIds = useAtomFamilySelectorValue(
    fullyLoadedOneToManyParentIdsFamilySelector,
    { parentMetadataEntityKey: 'objectMetadataItems', relationName: 'views' },
  );

  return (
    isNonEmptyString(objectMetadataId) &&
    loadedObjectMetadataIds.includes(objectMetadataId)
  );
};
