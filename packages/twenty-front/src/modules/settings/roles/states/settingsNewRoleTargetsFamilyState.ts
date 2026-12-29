import { type RoleTargets } from '@/settings/roles/types/RoleWithPartialMembers';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

// Picked while creating a role, and assigned once the role is saved
export const settingsNewRoleTargetsFamilyState = createAtomFamilyState<
  RoleTargets,
  string
>({
  key: 'settingsNewRoleTargetsFamilyState',
  scope: 'routed-flow',
  defaultValue: { workspaceMembers: [], agents: [], apiKeys: [] },
});
