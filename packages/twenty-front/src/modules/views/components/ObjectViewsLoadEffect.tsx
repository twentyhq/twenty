import { areMetadataItemRelationsFullyLoadedFamilySelector } from '@/metadata-store/states/areMetadataItemRelationsFullyLoadedFamilySelector';
import { isMinimalMetadataLoadedSelector } from '@/metadata-store/states/isMinimalMetadataLoadedSelector';
import { isMetadataStoreEntityUpToDateFamilySelector } from '@/metadata-store/states/isMetadataStoreEntityUpToDateFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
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
  const isMinimalMetadataLoaded = useAtomStateValue(
    isMinimalMetadataLoadedSelector,
  );
  const { loadObjectViews } = useLoadObjectViews();

  useEffect(() => {
    if (
      !isMinimalMetadataLoaded ||
      !areViewsUpToDate ||
      areObjectViewsFullyLoaded
    ) {
      return;
    }

    loadObjectViews(objectMetadataId).catch(logError);
  }, [
    isMinimalMetadataLoaded,
    areViewsUpToDate,
    areObjectViewsFullyLoaded,
    objectMetadataId,
    loadObjectViews,
  ]);

  return null;
};
