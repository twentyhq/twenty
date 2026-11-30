import { useFetchObjectViews } from '@/metadata-store/hooks/useFetchObjectViews';
import { type LazyLoadedMetadataRelation } from '@/metadata-store/types/LazyLoadedMetadataRelation';
import { type LazyLoadedMetadataRelationFetcher } from '@/metadata-store/types/LazyLoadedMetadataRelationFetcher';
import { useMemo } from 'react';

export const useLazyLoadedMetadataRelationFetchers = () => {
  const { fetchObjectViews } = useFetchObjectViews();

  return useMemo<
    Record<LazyLoadedMetadataRelation, LazyLoadedMetadataRelationFetcher>
  >(() => ({ views: fetchObjectViews }), [fetchObjectViews]);
};
