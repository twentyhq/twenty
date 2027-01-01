import { type ItemPermissionFlagType } from 'twenty-shared/application';
import { ItemPermissionFlag } from 'twenty-shared/constants';

import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';

export const READ_PERMISSION_FLAG_BY_PRIVATABLE_METADATA_NAME: Partial<
  Record<PrivatableMetadataName, ItemPermissionFlagType>
> = {
  workflow: ItemPermissionFlag.WORKFLOW_READ,
  agent: ItemPermissionFlag.AGENT_READ,
  view: ItemPermissionFlag.VIEW_READ,
  pageLayout: ItemPermissionFlag.PAGE_READ,
};
