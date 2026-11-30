import { LAZY_LOADED_METADATA_RELATIONS } from '@/metadata-store/constants/LazyLoadedMetadataRelations';
import { OBJECT_VIEWS_LOAD_RETRY_DELAY_IN_MS } from '@/metadata-store/constants/ObjectViewsLoadRetryDelayInMs';
import { useLoadObjectViews } from '@/metadata-store/hooks/useLoadObjectViews';
import { useMetadataStoreRelationLoading } from '@/metadata-store/hooks/useMetadataStoreRelationLoading';
import { metadataStoreStatusFamilySelector } from '@/metadata-store/states/metadataStoreStatusFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { isNonEmptyString } from '@sniptt/guards';
import { useEffect, useState } from 'react';
import { logError } from '~/utils/logError';

export const useEnsureObjectViewsLoaded = (
  objectMetadataIds: (string | null | undefined)[],
) => {
  const { areRelationsLoaded } = useMetadataStoreRelationLoading(
    'objectMetadataItems',
  );
  const viewsStatus = useAtomFamilySelectorValue(
    metadataStoreStatusFamilySelector,
    'views',
  );
  const { loadObjectViews, displayObjectViews } = useLoadObjectViews();
  const [failedLoadCount, setFailedLoadCount] = useState(0);

  const displayedObjectMetadataIds = [
    ...new Set(objectMetadataIds.filter(isNonEmptyString)),
  ];
  const displayedObjectMetadataIdsKey = displayedObjectMetadataIds.join(',');

  const objectMetadataIdsWithoutViews = displayedObjectMetadataIds.filter(
    (objectMetadataId) =>
      !areRelationsLoaded({
        id: objectMetadataId,
        relations: LAZY_LOADED_METADATA_RELATIONS.objectMetadataItems,
      }),
  );

  const objectMetadataIdsToLoadKey =
    viewsStatus === 'up-to-date' ? objectMetadataIdsWithoutViews.join(',') : '';

  useEffect(() => {
    if (!isNonEmptyString(displayedObjectMetadataIdsKey)) {
      return;
    }

    return displayObjectViews(displayedObjectMetadataIdsKey.split(','));
  }, [displayedObjectMetadataIdsKey, displayObjectViews]);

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

  const areObjectViewsLoaded =
    objectMetadataIds.every(isNonEmptyString) &&
    objectMetadataIdsWithoutViews.length === 0;

  return { areObjectViewsLoaded };
};
