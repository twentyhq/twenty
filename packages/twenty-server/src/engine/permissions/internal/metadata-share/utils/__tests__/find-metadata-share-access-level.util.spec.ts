/* @license Enterprise */

import {
  ItemPermissionFlag,
  TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/constants';

import { findMetadataShareAccessLevel } from 'src/engine/permissions/internal/metadata-share/utils/find-metadata-share-access-level.util';
import { MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';

describe('findMetadataShareAccessLevel', () => {
  it.each([
    {
      permissionFlags: [ItemPermissionFlag.WORKFLOW_READ],
      expected: MetadataShareAccessLevel.VIEWER,
    },
    {
      permissionFlags: [
        ItemPermissionFlag.WORKFLOW_RUN,
        ItemPermissionFlag.WORKFLOW_READ,
      ],
      expected: MetadataShareAccessLevel.RUNNER,
    },
    {
      permissionFlags: [
        ItemPermissionFlag.WORKFLOW_READ,
        ItemPermissionFlag.WORKFLOW_RUN,
        ItemPermissionFlag.WORKFLOW_UPDATE,
      ],
      expected: MetadataShareAccessLevel.EDITOR,
    },
    {
      permissionFlags: [ItemPermissionFlag.WORKFLOW_RUN],
      expected: undefined,
    },
  ])('reads $permissionFlags as $expected', ({ permissionFlags, expected }) => {
    expect(
      findMetadataShareAccessLevel({
        metadataName: ShareableMetadataName.WORKFLOW,
        permissionFlagUniversalIdentifiers: permissionFlags.map(
          (permissionFlag) =>
            TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[permissionFlag],
        ),
      }),
    ).toBe(expected);
  });
});
