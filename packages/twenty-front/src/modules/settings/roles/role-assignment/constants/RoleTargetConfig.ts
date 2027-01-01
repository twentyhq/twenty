import { type RoleManifest } from 'twenty-shared/application';
import { type CurrentWorkspaceMember } from '@/auth/states/currentWorkspaceMemberState';
import { t } from '@lingui/core/macro';
import { type FlatAgent } from '@/metadata-store/types/FlatAgent';
import { type ApiKeyForRole } from '~/generated-metadata/graphql';
import {
  type PartialWorkspaceMember,
  type RoleTargets,
} from '@/settings/roles/types/RoleWithPartialMembers';
import { type RoleMaps } from '@/settings/roles/role-assignment/types/RoleMaps';

export const ROLE_TARGET_CONFIG = {
  member: {
    dropdownId: 'role-member-select',
    getRoleMap: (maps: RoleMaps) => maps.member,
    getName: (entity: CurrentWorkspaceMember) =>
      `${entity.name.firstName} ${entity.name.lastName}`,
    getAssignedIds: (roleTargets: Pick<RoleTargets, 'workspaceMembers'>) =>
      roleTargets.workspaceMembers.map(
        (member: PartialWorkspaceMember) => member.id,
      ),
    getExcludedIds: (assignedIds: string[], currentMemberId?: string) =>
      currentMemberId ? [...assignedIds, currentMemberId] : assignedIds,
    canBeAssigned: (
      settingsDraftRole: Pick<RoleManifest, 'canBeAssignedToUsers'>,
    ) => settingsDraftRole.canBeAssignedToUsers,
    buttonTitle: () => t`Assign to member`,
    tooltip: {
      anchorId: 'assign-member',
      content: () => t`All workspace members already have this role`,
      shouldShow: (allWorkspaceMembersHaveThisRole?: boolean) =>
        allWorkspaceMembersHaveThisRole ?? false,
    },
  },
  agent: {
    dropdownId: 'role-agent-select',
    getRoleMap: (maps: RoleMaps) => maps.agent,
    getName: (entity: FlatAgent) => entity.label,
    getAssignedIds: (roleTargets: Pick<RoleTargets, 'agents'>) =>
      roleTargets.agents.map((agent: FlatAgent) => agent.id),
    getExcludedIds: (assignedIds: string[]) => assignedIds,
    canBeAssigned: (
      settingsDraftRole: Pick<RoleManifest, 'canBeAssignedToAgents'>,
    ) => settingsDraftRole.canBeAssignedToAgents,
    buttonTitle: () => t`Assign to agent`,
    tooltip: null,
  },
  apiKey: {
    dropdownId: 'role-api-key-select',
    getRoleMap: (maps: RoleMaps) => maps.apiKey,
    getName: (entity: ApiKeyForRole) => entity.name,
    getAssignedIds: (roleTargets: Pick<RoleTargets, 'apiKeys'>) =>
      roleTargets.apiKeys.map((apiKey: ApiKeyForRole) => apiKey.id),
    getExcludedIds: (assignedIds: string[]) => assignedIds,
    canBeAssigned: (
      settingsDraftRole: Pick<RoleManifest, 'canBeAssignedToApiKeys'>,
    ) => settingsDraftRole.canBeAssignedToApiKeys,
    buttonTitle: () => t`Assign to API key`,
    tooltip: null,
  },
} as const;
