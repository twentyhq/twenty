export type MetadataShareMaps = {
  metadataIdsByUserWorkspaceIdAndMetadataName: Partial<
    Record<string, Partial<Record<string, string[]>>>
  >;
};
