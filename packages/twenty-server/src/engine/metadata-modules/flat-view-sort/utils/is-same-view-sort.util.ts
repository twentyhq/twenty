type ViewSortKey = {
  viewUniversalIdentifier: string;
  fieldMetadataUniversalIdentifier: string;
};

export const isSameViewSort = (
  viewSort: ViewSortKey,
  otherViewSort: ViewSortKey,
): boolean =>
  viewSort.viewUniversalIdentifier === otherViewSort.viewUniversalIdentifier &&
  viewSort.fieldMetadataUniversalIdentifier ===
    otherViewSort.fieldMetadataUniversalIdentifier;
