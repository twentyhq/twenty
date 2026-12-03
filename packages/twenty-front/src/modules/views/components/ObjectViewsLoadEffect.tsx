import { metadataStoreStatusFamilySelector } from '@/metadata-store/states/metadataStoreStatusFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { OBJECT_VIEWS_LOAD_RETRY_DELAY_IN_MS } from '@/views/constants/ObjectViewsLoadRetryDelayInMs';
import { useAreObjectViewsLoaded } from '@/views/hooks/useAreObjectViewsLoaded';
import { useLoadObjectViews } from '@/views/hooks/useLoadObjectViews';
import { useEffect, useState } from 'react';
import { logError } from '~/utils/logError';

type ObjectViewsLoadEffectProps = {
  objectMetadataId: string;
};

export const ObjectViewsLoadEffect = ({
  objectMetadataId,
}: ObjectViewsLoadEffectProps) => {
  const areObjectViewsLoaded = useAreObjectViewsLoaded(objectMetadataId);
  const viewsStatus = useAtomFamilySelectorValue(
    metadataStoreStatusFamilySelector,
    'views',
  );
  const { loadObjectViews, displayObjectViews } = useLoadObjectViews();
  const [failedLoadCount, setFailedLoadCount] = useState(0);

  useEffect(
    () => displayObjectViews(objectMetadataId),
    [objectMetadataId, displayObjectViews],
  );

  const shouldLoadObjectViews =
    viewsStatus === 'up-to-date' && !areObjectViewsLoaded;

  useEffect(() => {
    if (!shouldLoadObjectViews) {
      return;
    }

    let retryTimeout: ReturnType<typeof setTimeout> | undefined;

    loadObjectViews(objectMetadataId).catch((error) => {
      logError(error);
      retryTimeout = setTimeout(
        () => setFailedLoadCount((count) => count + 1),
        OBJECT_VIEWS_LOAD_RETRY_DELAY_IN_MS,
      );
    });

    return () => clearTimeout(retryTimeout);
  }, [
    shouldLoadObjectViews,
    objectMetadataId,
    loadObjectViews,
    failedLoadCount,
  ]);

  return null;
};
