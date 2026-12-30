/* @license Enterprise */

import { TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';

import { PERMISSION_FLAGS_BY_METADATA_SHARE_ACCESS_LEVEL } from 'src/engine/permissions/internal/metadata-share/constants/permission-flags-by-metadata-share-access-level.constant';
import { type MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';
import { type ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';

export const getMetadataSharePermissionFlagUniversalIdentifiers = ({
  metadataName,
  accessLevel,
}: {
  metadataName: ShareableMetadataName;
  accessLevel: MetadataShareAccessLevel;
}): string[] | undefined =>
  PERMISSION_FLAGS_BY_METADATA_SHARE_ACCESS_LEVEL[metadataName][
    accessLevel
  ]?.map(
    (permissionFlag) =>
      TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[permissionFlag],
  );
