import { type FlatAgent } from '@/metadata-store/types/FlatAgent';
import { type RoleManifest } from 'twenty-shared/application';
import { type Role, type WorkspaceMember } from '~/generated-metadata/graphql';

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

export type RoleTargets = Pick<Role, 'apiKeys'> & {
  workspaceMembers: PartialWorkspaceMember[];
  agents: FlatAgent[];
};

export type RoleWithPartialMembers = Pick<
  Role,
  | 'id'
  | 'universalIdentifier'
  | 'applicationId'
  | 'label'
  | 'description'
  | 'icon'
  | 'isEditable'
  | 'areRecordPermissionsEditable'
  | 'canBeAssignedToUsers'
  | 'canBeAssignedToAgents'
  | 'canBeAssignedToApiKeys'
> &
  RoleTargets & {
    manifest: RoleManifest;
  };
