import { type PermissionFlagPermissionType } from '@/application/permissionFlagManifestType';

export type ApplicationAccess = {
  canAccessApplication: boolean;
  canAccessAllPermissionFlags: boolean;
};

// plain data, as it is cached per role and carried by a run's auth context
export type RoleAccess = {
  source: 'role' | 'runScope';
  canUpdateAllSettings: boolean;
  canAccessAllTools: boolean;
  canAccessAllApplications: boolean;
  permissionFlagUniversalIdentifiers: string[];
  applicationAccessByUniversalIdentifier: Partial<
    Record<string, ApplicationAccess>
  >;
};

export type TwentyPermissionFlagAccess = Pick<
  RoleAccess,
  | 'canUpdateAllSettings'
  | 'canAccessAllTools'
  | 'permissionFlagUniversalIdentifiers'
>;

export type ApplicationKind =
  | 'twentyStandard'
  | 'workspaceCustom'
  | 'installed';

export type PermissionFlagReference = {
  universalIdentifier: string;
  permissionType: PermissionFlagPermissionType;
  applicationUniversalIdentifier: string;
};
