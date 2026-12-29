import { type ItemPermissionFlagType } from 'twenty-shared/application';
import { ItemPermissionFlag } from 'twenty-shared/constants';

export const SHAREABLE_ITEM_PERMISSION_FLAGS: ItemPermissionFlagType[] = [
  ItemPermissionFlag.WORKFLOW_READ,
  ItemPermissionFlag.WORKFLOW_UPDATE,
  ItemPermissionFlag.WORKFLOW_RUN,
];
