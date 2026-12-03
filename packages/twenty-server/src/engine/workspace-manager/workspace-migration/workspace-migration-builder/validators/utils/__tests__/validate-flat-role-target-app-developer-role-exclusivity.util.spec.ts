import { MEMBER_ROLE_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { buildWorkspaceCustomApplicationAppDeveloperFlatRole } from 'src/engine/metadata-modules/flat-role/utils/build-workspace-custom-application-app-developer-flat-role.util';
import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';
import { RoleTargetExceptionCode } from 'src/engine/metadata-modules/role/exceptions/role-target.exception';
import { validateFlatRoleTargetAppDeveloperRoleExclusivity } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-role-target-app-developer-role-exclusivity.util';

const WORKSPACE_CUSTOM_APPLICATION: Pick<
  FlatApplication,
  'id' | 'universalIdentifier'
> = {
  id: '0b6c3a8e-2f4d-4c1a-9e57-6d2b8f1a3c40',
  universalIdentifier: 'workspace-custom-application',
};

const APP_DEVELOPER_ROLE = buildWorkspaceCustomApplicationAppDeveloperFlatRole({
  workspaceId: '5d1e7c92-8a3b-4f60-b2c4-9e0a7d6f1b38',
  ownerFlatApplication: WORKSPACE_CUSTOM_APPLICATION,
});

const DEVELOPER_WORKSPACE_FLAT_ROLE_MAPS = {
  byUniversalIdentifier: {
    [APP_DEVELOPER_ROLE.universalIdentifier]: APP_DEVELOPER_ROLE,
  },
};

const CRM_WORKSPACE_FLAT_ROLE_MAPS = { byUniversalIdentifier: {} };

const ADMIN_ROLE = {
  universalIdentifier: ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
  label: 'Admin',
};

const USER_ROLE_TARGET = {
  agentUniversalIdentifier: null,
  targetApplicationUniversalIdentifier: null,
};

const AGENT_ROLE_TARGET = {
  agentUniversalIdentifier: 'agent-universal-identifier',
  targetApplicationUniversalIdentifier: null,
};

const USER_BUILD_OPTIONS = {
  isSystemBuild: false,
  applicationUniversalIdentifier:
    WORKSPACE_CUSTOM_APPLICATION.universalIdentifier,
  workspaceCustomApplicationUniversalIdentifier:
    WORKSPACE_CUSTOM_APPLICATION.universalIdentifier,
};

const INSTALLED_APPLICATION_BUILD_OPTIONS = {
  ...USER_BUILD_OPTIONS,
  applicationUniversalIdentifier: 'installed-application',
};

describe('validateFlatRoleTargetAppDeveloperRoleExclusivity', () => {
  it.each([
    ['Admin', ADMIN_ROLE],
    [
      'Member',
      {
        universalIdentifier: MEMBER_ROLE_UNIVERSAL_IDENTIFIER,
        label: 'Member',
      },
    ],
    [
      'a custom role',
      {
        universalIdentifier: '6f1c2a54-91d3-4b7e-a0f2-3c8d5e7b9a10',
        label: 'Sales',
      },
    ],
  ])('should refuse %s in a developer workspace', (_, flatRole) => {
    expect(
      validateFlatRoleTargetAppDeveloperRoleExclusivity({
        flatRole,
        flatRoleTarget: USER_ROLE_TARGET,
        flatRoleMaps: DEVELOPER_WORKSPACE_FLAT_ROLE_MAPS,
        buildOptions: USER_BUILD_OPTIONS,
      }).map(({ code }) => code),
    ).toEqual([RoleTargetExceptionCode.ROLE_CANNOT_BE_ASSIGNED_TO_ENTITY]);
  });

  it('should allow the App developer role in a developer workspace', () => {
    expect(
      validateFlatRoleTargetAppDeveloperRoleExclusivity({
        flatRole: APP_DEVELOPER_ROLE,
        flatRoleTarget: USER_ROLE_TARGET,
        flatRoleMaps: DEVELOPER_WORKSPACE_FLAT_ROLE_MAPS,
        buildOptions: USER_BUILD_OPTIONS,
      }),
    ).toEqual([]);
  });

  it('should allow any role in a workspace without the App developer role', () => {
    expect(
      validateFlatRoleTargetAppDeveloperRoleExclusivity({
        flatRole: ADMIN_ROLE,
        flatRoleTarget: USER_ROLE_TARGET,
        flatRoleMaps: CRM_WORKSPACE_FLAT_ROLE_MAPS,
        buildOptions: USER_BUILD_OPTIONS,
      }),
    ).toEqual([]);
  });

  it('should allow any role when the App developer identifier is held by a role the workspace does not own', () => {
    expect(
      validateFlatRoleTargetAppDeveloperRoleExclusivity({
        flatRole: ADMIN_ROLE,
        flatRoleTarget: USER_ROLE_TARGET,
        flatRoleMaps: {
          byUniversalIdentifier: {
            [APP_DEVELOPER_ROLE.universalIdentifier]: {
              ...APP_DEVELOPER_ROLE,
              applicationUniversalIdentifier: 'installed-application',
            },
          },
        },
        buildOptions: USER_BUILD_OPTIONS,
      }),
    ).toEqual([]);
  });

  it('should allow any role in a system build', () => {
    expect(
      validateFlatRoleTargetAppDeveloperRoleExclusivity({
        flatRole: ADMIN_ROLE,
        flatRoleTarget: USER_ROLE_TARGET,
        flatRoleMaps: DEVELOPER_WORKSPACE_FLAT_ROLE_MAPS,
        buildOptions: { ...USER_BUILD_OPTIONS, isSystemBuild: true },
      }),
    ).toEqual([]);
  });

  it('should allow a role granted to an installed application', () => {
    expect(
      validateFlatRoleTargetAppDeveloperRoleExclusivity({
        flatRole: ADMIN_ROLE,
        flatRoleTarget: {
          agentUniversalIdentifier: null,
          targetApplicationUniversalIdentifier: 'installed-application',
        },
        flatRoleMaps: DEVELOPER_WORKSPACE_FLAT_ROLE_MAPS,
        buildOptions: USER_BUILD_OPTIONS,
      }),
    ).toEqual([]);
  });

  it('should refuse an agent role target written by the workspace', () => {
    expect(
      validateFlatRoleTargetAppDeveloperRoleExclusivity({
        flatRole: ADMIN_ROLE,
        flatRoleTarget: AGENT_ROLE_TARGET,
        flatRoleMaps: DEVELOPER_WORKSPACE_FLAT_ROLE_MAPS,
        buildOptions: USER_BUILD_OPTIONS,
      }).map(({ code }) => code),
    ).toEqual([RoleTargetExceptionCode.ROLE_CANNOT_BE_ASSIGNED_TO_ENTITY]);
  });

  it('should allow an agent role target shipped by an installed application', () => {
    expect(
      validateFlatRoleTargetAppDeveloperRoleExclusivity({
        flatRole: ADMIN_ROLE,
        flatRoleTarget: AGENT_ROLE_TARGET,
        flatRoleMaps: DEVELOPER_WORKSPACE_FLAT_ROLE_MAPS,
        buildOptions: INSTALLED_APPLICATION_BUILD_OPTIONS,
      }),
    ).toEqual([]);
  });
});
