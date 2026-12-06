export type MetadataShareMaps = {
  entityIdsByUserWorkspaceIdAndMetadataName: Partial<
    Record<string, Partial<Record<string, string[]>>>
  >;
};
