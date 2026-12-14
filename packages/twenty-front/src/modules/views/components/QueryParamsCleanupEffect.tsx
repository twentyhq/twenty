import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { useHasFiltersInQueryParams } from '@/views/hooks/internal/useHasFiltersInQueryParams';
import { useSortsFromQueryParams } from '@/views/hooks/internal/useSortsFromQueryParams';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { hasInitializedCurrentRecordSortsComponentFamilyState } from '@/views/states/hasInitializedCurrentRecordSortsComponentFamilyState';
import { useAtomComponentFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyStateValue';

export const QueryParamsCleanupEffect = () => {
  const { hasFiltersQueryParams } = useHasFiltersInQueryParams();
  const { hasSortsQueryParams, objectMetadataItem } = useSortsFromQueryParams();

  const { currentView } = useGetCurrentViewOnly();

  const hasInitializedCurrentRecordSorts = useAtomComponentFamilyStateValue(
    hasInitializedCurrentRecordSortsComponentFamilyState,
    { viewId: currentView?.id },
  );

  const [searchParams, setSearchParams] = useSearchParams();

  const [hasCleanedQueryParams, setHasCleanedQueryParams] = useState(false);

  const currentViewObjectMetadataItemIsDifferentFromUrlObjectMetadataItem =
    currentView?.objectMetadataId !== objectMetadataItem.id;

  useEffect(() => {
    if (
      currentViewObjectMetadataItemIsDifferentFromUrlObjectMetadataItem ||
      !hasInitializedCurrentRecordSorts ||
      hasCleanedQueryParams
    ) {
      return;
    }

    if (!hasFiltersQueryParams && !hasSortsQueryParams) {
      return;
    }

    const newParams = new URLSearchParams(searchParams);

    Array.from(newParams.keys()).forEach((key) => {
      if (
        key.startsWith('filter[') ||
        key.startsWith('filterDisplayValue[') ||
        key.startsWith('filterGroup[') ||
        key.startsWith('sort[')
      ) {
        newParams.delete(key);
      }
    });

    setSearchParams(newParams, { replace: true });
    setHasCleanedQueryParams(true);
  }, [
    currentViewObjectMetadataItemIsDifferentFromUrlObjectMetadataItem,
    hasFiltersQueryParams,
    hasSortsQueryParams,
    hasCleanedQueryParams,
    hasInitializedCurrentRecordSorts,
    searchParams,
    setSearchParams,
  ]);

  return null;
};
