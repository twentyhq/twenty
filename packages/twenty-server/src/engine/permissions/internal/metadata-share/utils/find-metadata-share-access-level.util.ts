/* @license Enterprise */

import { getMetadataSharePermissionFlagUniversalIdentifiers } from 'src/engine/permissions/internal/metadata-share/utils/get-metadata-share-permission-flag-universal-identifiers.util';
import { MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';
import { type ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';

const ACCESS_LEVELS_FROM_WIDEST = [
  MetadataShareAccessLevel.EDITOR,
  MetadataShareAccessLevel.RUNNER,
  MetadataShareAccessLevel.VIEWER,
];

export const findMetadataShareAccessLevel = ({
  metadataName,
  permissionFlagUniversalIdentifiers,
}: {
  metadataName: ShareableMetadataName;
  permissionFlagUniversalIdentifiers: string[];
}): MetadataShareAccessLevel | undefined =>
  ACCESS_LEVELS_FROM_WIDEST.find((accessLevel) =>
    getMetadataSharePermissionFlagUniversalIdentifiers({
      metadataName,
      accessLevel,
    })?.every((universalIdentifier) =>
      permissionFlagUniversalIdentifiers.includes(universalIdentifier),
    ),
  );
