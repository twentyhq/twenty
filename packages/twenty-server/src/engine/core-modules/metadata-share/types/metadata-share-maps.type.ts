type UserWorkspaceId = string;
type RoleId = string;
type MetadataName = string;
type MetadataId = string;

export type MetadataIdsByMetadataName = Partial<
  Record<MetadataName, MetadataId[]>
>;

export type MetadataShareMaps = {
  metadataIdsByUserWorkspaceIdAndMetadataName: Partial<
    Record<UserWorkspaceId, MetadataIdsByMetadataName>
  >;
  metadataIdsByRoleIdAndMetadataName: Partial<
    Record<RoleId, MetadataIdsByMetadataName>
  >;
};
