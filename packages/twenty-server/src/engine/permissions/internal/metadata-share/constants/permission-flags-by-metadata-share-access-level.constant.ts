/* @license Enterprise */

import { type ItemPermissionFlagType } from 'twenty-shared/application';
import { ItemPermissionFlag } from 'twenty-shared/constants';

import { MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';

export const PERMISSION_FLAGS_BY_METADATA_SHARE_ACCESS_LEVEL: Record<
  ShareableMetadataName,
  Partial<Record<MetadataShareAccessLevel, ItemPermissionFlagType[]>>
> = {
  [ShareableMetadataName.WORKFLOW]: {
    [MetadataShareAccessLevel.VIEWER]: [ItemPermissionFlag.WORKFLOW_READ],
    [MetadataShareAccessLevel.RUNNER]: [
      ItemPermissionFlag.WORKFLOW_READ,
      ItemPermissionFlag.WORKFLOW_RUN,
    ],
    [MetadataShareAccessLevel.EDITOR]: [
      ItemPermissionFlag.WORKFLOW_READ,
      ItemPermissionFlag.WORKFLOW_RUN,
      ItemPermissionFlag.WORKFLOW_UPDATE,
    ],
  },
  [ShareableMetadataName.AGENT]: {
    [MetadataShareAccessLevel.VIEWER]: [ItemPermissionFlag.AGENT_READ],
    [MetadataShareAccessLevel.RUNNER]: [
      ItemPermissionFlag.AGENT_READ,
      ItemPermissionFlag.AGENT_RUN,
    ],
    [MetadataShareAccessLevel.EDITOR]: [
      ItemPermissionFlag.AGENT_READ,
      ItemPermissionFlag.AGENT_RUN,
      ItemPermissionFlag.AGENT_UPDATE,
    ],
  },
  [ShareableMetadataName.PAGE_LAYOUT]: {
    [MetadataShareAccessLevel.VIEWER]: [ItemPermissionFlag.PAGE_READ],
    [MetadataShareAccessLevel.EDITOR]: [
      ItemPermissionFlag.PAGE_READ,
      ItemPermissionFlag.PAGE_UPDATE,
    ],
  },
  [ShareableMetadataName.VIEW]: {
    [MetadataShareAccessLevel.VIEWER]: [ItemPermissionFlag.VIEW_READ],
    [MetadataShareAccessLevel.EDITOR]: [
      ItemPermissionFlag.VIEW_READ,
      ItemPermissionFlag.VIEW_UPDATE,
    ],
  },
};
