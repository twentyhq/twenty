export const getSidePanelSearchRecordsToDisplay = <TSearchRecord>({
  searchRecords,
  searchInput,
  isLoading,
  isSearchSkipped,
  hasSearchSettledSinceLastSkip,
  displayedSearchInput,
}: {
  searchRecords: TSearchRecord[];
  searchInput: string;
  isLoading: boolean;
  isSearchSkipped: boolean;
  hasSearchSettledSinceLastSkip: boolean;
  displayedSearchInput: string;
}) => {
  const nextHasSearchSettledSinceLastSkip =
    !isSearchSkipped && (!isLoading || hasSearchSettledSinceLastSkip);

  return {
    hasSearchSettledSinceLastSkip: nextHasSearchSettledSinceLastSkip,
    searchRecordsToDisplay:
      isLoading && !nextHasSearchSettledSinceLastSkip ? [] : searchRecords,
    displayedSearchInput: isLoading ? displayedSearchInput : searchInput,
  };
};
