import { type FlatMetadataShare } from 'src/engine/core-modules/metadata-share/types/flat-metadata-share.type';

export type FlatMetadataShareMaps = {
  byId: Partial<Record<string, FlatMetadataShare>>;
  idsBySharedWithUserWorkspaceId: Partial<Record<string, string[]>>;
  idsBySharedWithRoleId: Partial<Record<string, string[]>>;
};
