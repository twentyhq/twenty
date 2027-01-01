import { ItemPermissionFlag } from 'twenty-shared/constants';
import { type TwentyPermissionFlag } from 'twenty-shared/application';
import { type AllMetadataName } from 'twenty-shared/metadata';

export const REQUIRED_PERMISSION_FLAG_BY_BROADCAST_ENTITY_NAME = {
  workflow: ItemPermissionFlag.WORKFLOW_READ,
  workflowVersion: ItemPermissionFlag.WORKFLOW_READ,
} as const satisfies Partial<Record<AllMetadataName, TwentyPermissionFlag>>;

export const getRequiredPermissionFlagForBroadcastEntityName = (
  entityName: string,
): TwentyPermissionFlag | undefined =>
  REQUIRED_PERMISSION_FLAG_BY_BROADCAST_ENTITY_NAME[
    entityName as keyof typeof REQUIRED_PERMISSION_FLAG_BY_BROADCAST_ENTITY_NAME
  ];
