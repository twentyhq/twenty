import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';

export const createEmptyRoleIdsByTarget = (): RoleIdsByTarget => ({
  userWorkspaceId: {},
  apiKeyId: {},
  agentId: {},
  webhookId: {},
  workflowId: {},
  targetApplicationId: {},
});
