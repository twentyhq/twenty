import { areMetadataItemRelationsFullyLoadedFamilySelector } from '@/metadata-store/states/areMetadataItemRelationsFullyLoadedFamilySelector';
import { metadataStoreStatusFamilySelector } from '@/metadata-store/states/metadataStoreStatusFamilySelector';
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
  const viewsStatus = useAtomFamilySelectorValue(
    metadataStoreStatusFamilySelector,
    'views',
  );
  const { loadObjectViews } = useLoadObjectViews();

  useEffect(() => {
    if (viewsStatus !== 'up-to-date' || areObjectViewsFullyLoaded) {
      return;
    }

    loadObjectViews(objectMetadataId).catch(logError);
  }, [
    viewsStatus,
    areObjectViewsFullyLoaded,
    objectMetadataId,
    loadObjectViews,
  ]);

  return null;
};
