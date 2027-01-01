import { type RoleAccess } from 'twenty-shared/application';
import {
  PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';

import { MISSING_ROLE_ACCESS } from 'src/engine/permissions/role/constants/missing-role-access.constant';
import { findUserWorkspaceIdsWithPermissionFlags } from 'src/engine/permissions/role/utils/find-user-workspace-ids-with-permission-flags.util';

const buildRoleAccess = (roleAccess: Partial<RoleAccess>): RoleAccess => ({
  ...MISSING_ROLE_ACCESS,
  ...roleAccess,
});

const rolesAccess = {
  none: buildRoleAccess({}),
  settings: buildRoleAccess({ canUpdateAllSettings: true }),
  tools: buildRoleAccess({ canAccessAllTools: true }),
  workflows: buildRoleAccess({
    permissionFlagUniversalIdentifiers: [
      SystemPermissionFlag[PermissionFlagType.WORKFLOWS],
    ],
  }),
};

const findUserWorkspaceIds = ({
  permissionFlags,
  roleIdsByUserWorkspaceId,
}: {
  permissionFlags: PermissionFlagType[];
  roleIdsByUserWorkspaceId: Record<string, string[]>;
}) => [
  ...findUserWorkspaceIdsWithPermissionFlags({
    permissionFlags,
    roleIdsByTarget: { userWorkspaceId: roleIdsByUserWorkspaceId },
    rolesAccess,
  }),
];

describe('findUserWorkspaceIdsWithPermissionFlags', () => {
  it('returns the members of roles granted the flag, directly or through all settings', () => {
    expect(
      findUserWorkspaceIds({
        permissionFlags: [PermissionFlagType.WORKFLOWS],
        roleIdsByUserWorkspaceId: {
          'uw-none': ['none'],
          'uw-flag': ['workflows'],
          'uw-settings': ['settings'],
          'uw-deleted-role': ['deleted'],
        },
      }),
    ).toEqual(['uw-flag', 'uw-settings']);
  });

  it('uses the tool base permission for a tool flag', () => {
    const roleIdsByUserWorkspaceId = {
      'uw-tool': ['tools'],
      'uw-settings': ['settings'],
    };

    expect(
      findUserWorkspaceIds({
        permissionFlags: [PermissionFlagType.VIEWS],
        roleIdsByUserWorkspaceId,
      }),
    ).toEqual(['uw-tool']);
    expect(
      findUserWorkspaceIds({
        permissionFlags: [PermissionFlagType.WORKFLOWS],
        roleIdsByUserWorkspaceId,
      }),
    ).toEqual(['uw-settings']);
  });

  it('requires every flag, which different roles of the member can grant', () => {
    expect(
      findUserWorkspaceIds({
        permissionFlags: [
          PermissionFlagType.WORKFLOWS,
          PermissionFlagType.VIEWS,
        ],
        roleIdsByUserWorkspaceId: {
          'uw-one-flag': ['workflows'],
          'uw-both-flags': ['workflows', 'tools'],
        },
      }),
    ).toEqual(['uw-both-flags']);
  });
});
