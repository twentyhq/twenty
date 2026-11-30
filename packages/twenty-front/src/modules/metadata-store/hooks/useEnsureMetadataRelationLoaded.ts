import { METADATA_RELATION_LOAD_RETRY_DELAY_IN_MS } from '@/metadata-store/constants/MetadataRelationLoadRetryDelayInMs';
import { useLoadMetadataRelations } from '@/metadata-store/hooks/useLoadMetadataRelations';
import { useMetadataStoreRelationLoading } from '@/metadata-store/hooks/useMetadataStoreRelationLoading';
import { metadataStoreStatusFamilySelector } from '@/metadata-store/states/metadataStoreStatusFamilySelector';
import { type LazyLoadedMetadataRelation } from '@/metadata-store/types/LazyLoadedMetadataRelation';
import { computeDisplayedMetadataRelationParentIds } from '@/metadata-store/utils/computeDisplayedMetadataRelationParentIds';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { isNonEmptyString } from '@sniptt/guards';
import { useEffect, useState } from 'react';
import { logError } from '~/utils/logError';

export const useEnsureMetadataRelationLoaded = ({
  relation,
  parentIds,
}: {
  relation: LazyLoadedMetadataRelation;
  parentIds: (string | null | undefined)[];
}) => {
  const { isRelationLoaded } = useMetadataStoreRelationLoading(relation);
  const relationStatus = useAtomFamilySelectorValue(
    metadataStoreStatusFamilySelector,
    relation,
  );
  const { loadRelation, displayRelation } = useLoadMetadataRelations();
  const [failedLoadCount, setFailedLoadCount] = useState(0);

  const { displayedParentIds, parentIdsWithoutRelation } =
    computeDisplayedMetadataRelationParentIds({ parentIds, isRelationLoaded });
  const displayedParentIdsKey = displayedParentIds.join(',');

  const parentIdsToLoadKey =
    relationStatus === 'up-to-date' ? parentIdsWithoutRelation.join(',') : '';

  useEffect(() => {
    if (!isNonEmptyString(displayedParentIdsKey)) {
      return;
    }

    return displayRelation({
      relation,
      parentIds: displayedParentIdsKey.split(','),
    });
  }, [relation, displayedParentIdsKey, displayRelation]);

  useEffect(() => {
    if (!isNonEmptyString(parentIdsToLoadKey)) {
      return;
    }

    let retryTimeout: ReturnType<typeof setTimeout> | undefined;

    Promise.all(
      parentIdsToLoadKey
        .split(',')
        .map((parentId) => loadRelation({ relation, parentId })),
    ).catch((error) => {
      logError(error);
      retryTimeout = setTimeout(
        () => setFailedLoadCount((count) => count + 1),
        METADATA_RELATION_LOAD_RETRY_DELAY_IN_MS,
      );
    });

    return () => clearTimeout(retryTimeout);
  }, [relation, parentIdsToLoadKey, loadRelation, failedLoadCount]);

  const isMetadataRelationLoaded =
    parentIds.every(isNonEmptyString) && parentIdsWithoutRelation.length === 0;

  return { isMetadataRelationLoaded };
};
