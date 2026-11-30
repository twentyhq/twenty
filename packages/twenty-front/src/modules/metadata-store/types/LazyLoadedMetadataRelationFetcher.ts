export type LazyLoadedMetadataRelationFetcher = (
  parentId: string,
) => Promise<() => void>;
