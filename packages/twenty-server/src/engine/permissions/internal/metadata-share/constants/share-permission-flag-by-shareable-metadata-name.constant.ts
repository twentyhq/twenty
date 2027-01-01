/* @license Enterprise */

import { type ItemPermissionFlagType } from 'twenty-shared/application';
import { ItemPermissionFlag } from 'twenty-shared/constants';

import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';

export const SHARE_PERMISSION_FLAG_BY_SHAREABLE_METADATA_NAME: Record<
  ShareableMetadataName,
  ItemPermissionFlagType
> = {
  [ShareableMetadataName.WORKFLOW]: ItemPermissionFlag.WORKFLOW_SHARE,
  [ShareableMetadataName.AGENT]: ItemPermissionFlag.AGENT_SHARE,
  [ShareableMetadataName.VIEW]: ItemPermissionFlag.VIEW_SHARE,
  [ShareableMetadataName.PAGE_LAYOUT]: ItemPermissionFlag.PAGE_SHARE,
};
