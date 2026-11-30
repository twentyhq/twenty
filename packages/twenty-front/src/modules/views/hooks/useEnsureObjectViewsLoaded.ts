import { useLoadObjectViews } from '@/metadata-store/hooks/useLoadObjectViews';
import { metadataStoreCompleteScopeIdsFamilySelector } from '@/metadata-store/states/metadataStoreCompleteScopeIdsFamilySelector';
import { metadataStoreStatusFamilySelector } from '@/metadata-store/states/metadataStoreStatusFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { OBJECT_VIEWS_LOAD_RETRY_DELAY_IN_MS } from '@/metadata-store/constants/ObjectViewsLoadRetryDelayInMs';
import { isNonEmptyString } from '@sniptt/guards';
import { useEffect, useState } from 'react';
import { logError } from '~/utils/logError';

export const useEnsureObjectViewsLoaded = (
  objectMetadataIds: (string | null | undefined)[],
) => {
  const completeViewsObjectMetadataIds = useAtomFamilySelectorValue(
    metadataStoreCompleteScopeIdsFamilySelector,
    'views',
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
                  !completeViewsObjectMetadataIds.includes(objectMetadataId),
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
      completeViewsObjectMetadataIds.includes(objectMetadataId),
  );

  return { areObjectViewsLoaded };
};
