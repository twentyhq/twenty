import { type SearchResultItem } from '@/side-panel/pages/search/types/SearchResultItem';
import { useObjectRecordSearchRecords } from '@/object-record/hooks/useObjectRecordSearchRecords';
import { useReadableObjectMetadataItems } from '@/object-metadata/hooks/useReadableObjectMetadataItems';
import { useSearchableObjectNameSingulars } from '@/side-panel/hooks/useSearchableObjectNameSingulars';
import { sidePanelSearchObjectFilterState } from '@/side-panel/states/sidePanelSearchObjectFilterState';
import { sidePanelSearchState } from '@/side-panel/states/sidePanelSearchState';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { SIDE_PANEL_SEARCH_RECORDS_DEBOUNCE_MS } from '@/side-panel/pages/search/constants/SidePanelSearchRecordsDebounceMs';
import { getSidePanelSearchRecordsToDisplay } from '@/side-panel/pages/search/utils/getSidePanelSearchRecordsToDisplay';
import { useMemo, useState } from 'react';
import { useDebounce } from 'use-debounce';
import { isNonEmptyString } from '@sniptt/guards';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useToast } from 'twenty-ui/components/feedback';

type UseSidePanelSearchRecordsParams = {
  shouldSkip?: boolean;
  shouldSkipEmptySearch?: boolean;
  shouldIgnoreObjectFilter?: boolean;
  limit?: number;
};

export const useSidePanelSearchRecords = ({
  shouldSkip = false,
  shouldSkipEmptySearch = false,
  shouldIgnoreObjectFilter = false,
  limit,
}: UseSidePanelSearchRecordsParams = {}) => {
  const sidePanelSearch = useAtomStateValue(sidePanelSearchState);
  const sidePanelSearchObjectFilter = useAtomStateValue(
    sidePanelSearchObjectFilterState,
  );
  const trimmedSidePanelSearch = sidePanelSearch.trim();

  const [deferredSidePanelSearch] = useDebounce(
    trimmedSidePanelSearch,
    SIDE_PANEL_SEARCH_RECORDS_DEBOUNCE_MS,
  );
  const { readableObjectMetadataItems } = useReadableObjectMetadataItems();
  const includedObjectNameSingulars = useSearchableObjectNameSingulars({
    selectedObjectNameSingular: shouldIgnoreObjectFilter
      ? null
      : sidePanelSearchObjectFilter,
  });

  const hasNoSearchableObject = includedObjectNameSingulars.length === 0;

  const isSkippedEmptySearch =
    shouldSkipEmptySearch &&
    (!isNonEmptyString(trimmedSidePanelSearch) ||
      !isNonEmptyString(deferredSidePanelSearch));

  const isSearchSkipped =
    shouldSkip || hasNoSearchableObject || isSkippedEmptySearch;

  const { loading, searchRecords, hasNextPage, error, fetchMoreRecords } =
    useObjectRecordSearchRecords({
      objectNameSingulars: includedObjectNameSingulars,
      searchInput: deferredSidePanelSearch,
      limit,
      skip: isSearchSkipped,
    });

  const { enqueueToast } = useToast();
  const [isFetchingMoreRecords, setIsFetchingMoreRecords] = useState(false);

  const fetchMoreSearchRecords = async () => {
    if (isFetchingMoreRecords) {
      return;
    }

    setIsFetchingMoreRecords(true);

    try {
      await fetchMoreRecords();
    } catch (fetchMoreError) {
      enqueueToast(getToastOptionsFromError({ error: fetchMoreError }));
    } finally {
      setIsFetchingMoreRecords(false);
    }
  };

  const [hasSearchSettledSinceLastSkip, setHasSearchSettledSinceLastSkip] =
    useState(false);

  const {
    hasSearchSettledSinceLastSkip: nextHasSearchSettledSinceLastSkip,
    searchRecordsToDisplay,
  } = getSidePanelSearchRecordsToDisplay({
    searchRecords,
    isLoading: loading,
    isSearchSkipped,
    hasSearchSettledSinceLastSkip,
  });

  if (nextHasSearchSettledSinceLastSkip !== hasSearchSettledSinceLastSkip) {
    setHasSearchSettledSinceLastSkip(nextHasSearchSettledSinceLastSkip);
  }

  const isWaitingForDebouncedSearch =
    deferredSidePanelSearch !== trimmedSidePanelSearch;

  const searchResultItems: SearchResultItem[] = useMemo(() => {
    return searchRecordsToDisplay.map((searchRecord) => ({
      id: searchRecord.recordId,
      label: searchRecord.label,
      objectNameSingular: searchRecord.objectNameSingular,
      recordId: searchRecord.recordId,
      imageUrl: searchRecord.imageUrl,
      objectLabel:
        readableObjectMetadataItems.find(
          (item) => item.nameSingular === searchRecord.objectNameSingular,
        )?.labelSingular ?? searchRecord.objectNameSingular,
      avatarShape:
        searchRecord.objectNameSingular === StandardObjectNameSingular.Company
          ? ('square' as const)
          : ('circle' as const),
    }));
  }, [searchRecordsToDisplay, readableObjectMetadataItems]);

  return {
    error,
    fetchMoreSearchRecords,
    hasNextPage,
    isFetchingMoreRecords,
    loading,
    isWaitingForDebouncedSearch,
    noResults: !searchResultItems.length,
    searchResultItems,
  };
};
