import { isMetadataItemFullyLoadedFamilySelector } from '@/metadata-store/states/isMetadataItemFullyLoadedFamilySelector';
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
  const areObjectViewsLoaded = useAtomFamilySelectorValue(
    isMetadataItemFullyLoadedFamilySelector,
    { metadataEntityKey: 'objectMetadataItems', id: objectMetadataId },
  );
  const viewsStatus = useAtomFamilySelectorValue(
    metadataStoreStatusFamilySelector,
    'views',
  );
  const { loadObjectViews } = useLoadObjectViews();

  useEffect(() => {
    if (viewsStatus !== 'up-to-date' || areObjectViewsLoaded) {
      return;
    }

    loadObjectViews(objectMetadataId).catch(logError);
  }, [viewsStatus, areObjectViewsLoaded, objectMetadataId, loadObjectViews]);

  return null;
};
