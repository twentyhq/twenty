export type MetadataStoreOptimisticUpdate = {
  token: number;
  values: Record<string, unknown>;
  serverValues: Record<string, unknown>;
};
