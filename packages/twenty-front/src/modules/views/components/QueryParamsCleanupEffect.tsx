import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { useHasFiltersInQueryParams } from '@/views/hooks/internal/useHasFiltersInQueryParams';
import { useSortsFromQueryParams } from '@/views/hooks/internal/useSortsFromQueryParams';
import { useIsCurrentViewReadyForQueryParams } from '@/views/hooks/internal/useIsCurrentViewReadyForQueryParams';

export const QueryParamsCleanupEffect = () => {
  const { hasFiltersQueryParams } = useHasFiltersInQueryParams();
  const { hasSortsQueryParams } = useSortsFromQueryParams();

  const [searchParams, setSearchParams] = useSearchParams();

  const [hasCleanedQueryParams, setHasCleanedQueryParams] = useState(false);

  const isCurrentViewReadyForQueryParams =
    useIsCurrentViewReadyForQueryParams();

  useEffect(() => {
    if (!isCurrentViewReadyForQueryParams || hasCleanedQueryParams) {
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
    isCurrentViewReadyForQueryParams,
    hasFiltersQueryParams,
    hasSortsQueryParams,
    hasCleanedQueryParams,
    searchParams,
    setSearchParams,
  ]);

  return null;
};
