import { type UniversalFlatRolePermissionFlag } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-permission-flag.type';

// Null when the permission covers every item
export const getRolePermissionFlagItemUniversalIdentifier = ({
  workflowUniversalIdentifier,
  inboxChannelUniversalIdentifier,
  agentUniversalIdentifier,
}: Pick<
  UniversalFlatRolePermissionFlag,
  | 'workflowUniversalIdentifier'
  | 'inboxChannelUniversalIdentifier'
  | 'agentUniversalIdentifier'
>): string | null =>
  workflowUniversalIdentifier ??
  inboxChannelUniversalIdentifier ??
  agentUniversalIdentifier;
