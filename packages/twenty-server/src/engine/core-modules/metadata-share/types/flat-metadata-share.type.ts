import { type RecordShareAccessLevel } from 'twenty-shared/types';

import { type MetadataShareEntity } from 'src/engine/core-modules/metadata-share/metadata-share.entity';

export type FlatMetadataShare = Pick<
  MetadataShareEntity,
  | 'id'
  | 'metadataName'
  | 'metadataId'
  | 'sharedWithUserWorkspaceId'
  | 'sharedWithRoleId'
> & {
  accessLevel: RecordShareAccessLevel;
  metadataUniversalIdentifier: string;
};
