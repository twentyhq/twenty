import { areMetadataItemRelationsFullyLoadedFamilySelector } from '@/metadata-store/states/areMetadataItemRelationsFullyLoadedFamilySelector';
import { isMetadataStoreEntityUpToDateFamilySelector } from '@/metadata-store/states/isMetadataStoreEntityUpToDateFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useLoadObjectViews } from '@/views/hooks/useLoadObjectViews';
import { useEffect } from 'react';
import { logError } from '~/utils/logError';

type ObjectViewsLoadEffectProps = {
  objectMetadataId: string;
};

export const ObjectViewsLoadEffect = ({
  objectMetadataId,
}: ObjectViewsLoadEffectProps) => {
  const areObjectViewsFullyLoaded = useAtomFamilySelectorValue(
    areMetadataItemRelationsFullyLoadedFamilySelector,
    { metadataEntityKey: 'objectMetadataItems', id: objectMetadataId },
  );
  const areViewsUpToDate = useAtomFamilySelectorValue(
    isMetadataStoreEntityUpToDateFamilySelector,
    'views',
  );
  const { loadObjectViews } = useLoadObjectViews();

  useEffect(() => {
    if (!areViewsUpToDate || areObjectViewsFullyLoaded) {
      return;
    }

    loadObjectViews(objectMetadataId).catch(logError);
  }, [
    areViewsUpToDate,
    areObjectViewsFullyLoaded,
    objectMetadataId,
    loadObjectViews,
  ]);

  return null;
};
