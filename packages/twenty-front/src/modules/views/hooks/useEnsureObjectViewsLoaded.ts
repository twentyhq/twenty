import { useLoadObjectViews } from '@/metadata-store/hooks/useLoadObjectViews';
import { loadedViewsObjectMetadataIdsState } from '@/metadata-store/states/loadedViewsObjectMetadataIdsState';
import { metadataStoreStatusFamilySelector } from '@/metadata-store/states/metadataStoreStatusFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { OBJECT_VIEWS_LOAD_RETRY_DELAY_IN_MS } from '@/metadata-store/constants/ObjectViewsLoadRetryDelayInMs';
import { isNonEmptyString } from '@sniptt/guards';
import { useEffect, useState } from 'react';
import { logError } from '~/utils/logError';

export const useEnsureObjectViewsLoaded = (
  objectMetadataIds: (string | null | undefined)[],
) => {
  const loadedViewsObjectMetadataIds = useAtomStateValue(
    loadedViewsObjectMetadataIdsState,
  );
  const viewsStatus = useAtomFamilySelectorValue(
    metadataStoreStatusFamilySelector,
    'views',
  );
  const { loadObjectViews } = useLoadObjectViews();
  const [failedLoadCount, setFailedLoadCount] = useState(0);

  const objectMetadataIdsToLoadKey =
    viewsStatus === 'up-to-date'
      ? [
          ...new Set(
            objectMetadataIds
              .filter(isNonEmptyString)
              .filter(
                (objectMetadataId) =>
                  !loadedViewsObjectMetadataIds.includes(objectMetadataId),
              ),
          ),
        ].join(',')
      : '';

  useEffect(() => {
    if (!isNonEmptyString(objectMetadataIdsToLoadKey)) {
      return;
    }

    let retryTimeout: ReturnType<typeof setTimeout> | undefined;

    Promise.all(
      objectMetadataIdsToLoadKey.split(',').map(loadObjectViews),
    ).catch((error) => {
      logError(error);
      retryTimeout = setTimeout(
        () => setFailedLoadCount((count) => count + 1),
        OBJECT_VIEWS_LOAD_RETRY_DELAY_IN_MS,
      );
    });

    return () => clearTimeout(retryTimeout);
  }, [objectMetadataIdsToLoadKey, loadObjectViews, failedLoadCount]);

  const areObjectViewsLoaded = objectMetadataIds.every(
    (objectMetadataId) =>
      isNonEmptyString(objectMetadataId) &&
      loadedViewsObjectMetadataIds.includes(objectMetadataId),
  );

  return { areObjectViewsLoaded };
};
