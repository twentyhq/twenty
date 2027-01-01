import { type toRoleAssignments } from 'src/engine/metadata-modules/role/tools/utils/to-role-assignments.util';

export const toRoleAssignmentCounts = ({
  workspaceMembers,
  agents,
  apiKeys,
}: ReturnType<typeof toRoleAssignments>) => ({
  workspaceMembers: workspaceMembers.length,
  agents: agents.length,
  apiKeys: apiKeys.length,
});
