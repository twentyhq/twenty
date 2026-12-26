import { type FlatAgent } from '@/metadata-store/types/FlatAgent';
import {
  type Role,
  type RoleApplication,
  type RolePermissionFlag,
  type WorkspaceMember,
} from '~/generated-metadata/graphql';

export type PartialWorkspaceMember = Omit<
  WorkspaceMember,
  | 'colorScheme'
  | 'uiScale'
  | 'openRecordIn'
  | 'locale'
  | 'timeZone'
  | 'dateFormat'
  | 'timeFormat'
  | 'calendarStartDay'
  | 'createdAt'
  | 'updatedAt'
>;

export type RoleWithPartialMembers = Omit<
  Role,
  | 'workspaceMembers'
  | 'agents'
  | 'canAccessAllAgentChatChannels'
  | 'permissionFlags'
  | 'roleApplications'
> & {
  workspaceMembers: PartialWorkspaceMember[];
  agents: FlatAgent[];
  roleApplications: Omit<RoleApplication, 'authorizedApplicationId'>[];
  permissionFlags?:
    | Pick<
        RolePermissionFlag,
        'id' | 'roleId' | 'permissionFlagUniversalIdentifier'
      >[]
    | null;
};
