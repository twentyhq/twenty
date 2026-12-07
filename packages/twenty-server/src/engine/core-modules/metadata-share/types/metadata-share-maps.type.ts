type MetadataIdsByRecipientIdAndMetadataName = Partial<
  Record<string, Partial<Record<string, string[]>>>
>;

export type MetadataShareMaps = {
  metadataIdsByUserWorkspaceIdAndMetadataName: MetadataIdsByRecipientIdAndMetadataName;
  metadataIdsByRoleIdAndMetadataName: MetadataIdsByRecipientIdAndMetadataName;
};
