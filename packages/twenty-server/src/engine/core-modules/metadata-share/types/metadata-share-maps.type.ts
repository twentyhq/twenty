type UserWorkspaceId = string;
type MetadataName = string;
type MetadataId = string;

export type MetadataShareMaps = {
  metadataIdsByUserWorkspaceIdAndMetadataName: Partial<
    Record<UserWorkspaceId, Partial<Record<MetadataName, MetadataId[]>>>
  >;
};
