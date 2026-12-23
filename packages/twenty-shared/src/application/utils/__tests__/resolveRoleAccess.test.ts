import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from '@/application/constants/TwentyStandardApplicationUniversalIdentifier';
import { type RoleAccess } from '@/application/roleAccessType';
import { buildRoleAccessFromGrants } from '@/application/utils/buildRoleAccessFromGrants';
import {
  getApplicationKind,
  isApplicationAuthorizedByRoleAccess,
  isPermissionFlagGrantedByRoleAccess,
  isTwentyPermissionFlagGrantedByRoleAccess,
} from '@/application/utils/resolveRoleAccess';
import { PermissionFlagType } from '@/constants/PermissionFlagType';
import { SystemPermissionFlag } from '@/constants/SystemPermissionFlag';

const EXA = 'exa-application';
const CUSTOM = 'custom-application';

const buildRoleAccess = (overrides: Partial<RoleAccess> = {}): RoleAccess => ({
  source: 'role',
  canUpdateAllSettings: false,
  canAccessAllTools: false,
  canAccessAllApplications: false,
  permissionFlagUniversalIdentifiers: [],
  applicationAccessByUniversalIdentifier: {},
  ...overrides,
});

const EXA_FLAG = {
  universalIdentifier: 'exa-flag',
  permissionType: 'tool' as const,
  applicationUniversalIdentifier: EXA,
};

const TWENTY_SETTINGS_FLAG = {
  universalIdentifier: SystemPermissionFlag[PermissionFlagType.ROLES],
  permissionType: 'settings' as const,
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
};

describe('getApplicationKind', () => {
  it('tells the standard, workspace custom and installed applications apart', () => {
    expect(
      getApplicationKind({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        workspaceCustomApplicationUniversalIdentifier: CUSTOM,
      }),
    ).toBe('twentyStandard');
    expect(
      getApplicationKind({
        applicationUniversalIdentifier: CUSTOM,
        workspaceCustomApplicationUniversalIdentifier: CUSTOM,
      }),
    ).toBe('workspaceCustom');
    expect(
      getApplicationKind({
        applicationUniversalIdentifier: EXA,
        workspaceCustomApplicationUniversalIdentifier: CUSTOM,
      }),
    ).toBe('installed');
  });
});

describe('isApplicationAuthorizedByRoleAccess', () => {
  it('follows the entry, or canAccessAllApplications without one', () => {
    const isExaAuthorized = (roleAccess: RoleAccess) =>
      isApplicationAuthorizedByRoleAccess({
        roleAccess,
        applicationUniversalIdentifier: EXA,
        applicationKind: 'installed',
      });

    expect(isExaAuthorized(buildRoleAccess())).toBe(false);
    expect(
      isExaAuthorized(buildRoleAccess({ canAccessAllApplications: true })),
    ).toBe(true);
    expect(
      isExaAuthorized(
        buildRoleAccess({
          canAccessAllApplications: true,
          applicationAccessByUniversalIdentifier: {
            [EXA]: {
              canAccessApplication: false,
              canAccessAllPermissionFlags: false,
            },
          },
        }),
      ),
    ).toBe(false);
  });

  it('always authorizes the standard application', () => {
    expect(
      isApplicationAuthorizedByRoleAccess({
        roleAccess: buildRoleAccess({ source: 'runScope' }),
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        applicationKind: 'twentyStandard',
      }),
    ).toBe(true);
  });

  it('opens the workspace custom application to every role, but not to a run scope that leaves it out', () => {
    const isCustomAuthorized = (roleAccess: RoleAccess) =>
      isApplicationAuthorizedByRoleAccess({
        roleAccess,
        applicationUniversalIdentifier: CUSTOM,
        applicationKind: 'workspaceCustom',
      });

    expect(isCustomAuthorized(buildRoleAccess())).toBe(true);
    expect(isCustomAuthorized(buildRoleAccess({ source: 'runScope' }))).toBe(
      false,
    );
    expect(
      isCustomAuthorized(
        buildRoleAccess({
          source: 'runScope',
          applicationAccessByUniversalIdentifier: {
            [CUSTOM]: {
              canAccessApplication: true,
              canAccessAllPermissionFlags: false,
            },
          },
        }),
      ),
    ).toBe(true);
  });
});

describe('isPermissionFlagGrantedByRoleAccess', () => {
  it('grants a Twenty flag through the role-wide switch of its type only', () => {
    expect(
      isPermissionFlagGrantedByRoleAccess({
        roleAccess: buildRoleAccess({ canUpdateAllSettings: true }),
        permissionFlag: TWENTY_SETTINGS_FLAG,
      }),
    ).toBe(true);
    expect(
      isPermissionFlagGrantedByRoleAccess({
        roleAccess: buildRoleAccess({
          canAccessAllTools: true,
          canAccessAllApplications: true,
        }),
        permissionFlag: TWENTY_SETTINGS_FLAG,
      }),
    ).toBe(false);
  });

  it('never grants an application flag through the role-wide switches', () => {
    expect(
      isPermissionFlagGrantedByRoleAccess({
        roleAccess: buildRoleAccess({
          canUpdateAllSettings: true,
          canAccessAllTools: true,
        }),
        permissionFlag: EXA_FLAG,
      }),
    ).toBe(false);
  });

  it('grants an application flag listed explicitly', () => {
    expect(
      isPermissionFlagGrantedByRoleAccess({
        roleAccess: buildRoleAccess({
          permissionFlagUniversalIdentifiers: [EXA_FLAG.universalIdentifier],
        }),
        permissionFlag: EXA_FLAG,
      }),
    ).toBe(true);
  });

  it('grants an application flag through canAccessAllApplications when the application has no entry', () => {
    expect(
      isPermissionFlagGrantedByRoleAccess({
        roleAccess: buildRoleAccess({ canAccessAllApplications: true }),
        permissionFlag: EXA_FLAG,
      }),
    ).toBe(true);
  });

  it('lets the entry take precedence over canAccessAllApplications', () => {
    const grantsExaFlag = (canAccessAllPermissionFlags: boolean) =>
      isPermissionFlagGrantedByRoleAccess({
        roleAccess: buildRoleAccess({
          canAccessAllApplications: !canAccessAllPermissionFlags,
          applicationAccessByUniversalIdentifier: {
            [EXA]: { canAccessApplication: true, canAccessAllPermissionFlags },
          },
        }),
        permissionFlag: EXA_FLAG,
      });

    expect(grantsExaFlag(true)).toBe(true);
    expect(grantsExaFlag(false)).toBe(false);
  });

  it('does not grant a flag through an entry that turns the application off', () => {
    expect(
      isPermissionFlagGrantedByRoleAccess({
        roleAccess: buildRoleAccess({
          applicationAccessByUniversalIdentifier: {
            [EXA]: {
              canAccessApplication: false,
              canAccessAllPermissionFlags: true,
            },
          },
        }),
        permissionFlag: EXA_FLAG,
      }),
    ).toBe(false);
  });
});

describe('isTwentyPermissionFlagGrantedByRoleAccess', () => {
  it('grants settings flags through canUpdateAllSettings only', () => {
    const grantsRoles = (roleAccess: RoleAccess) =>
      isTwentyPermissionFlagGrantedByRoleAccess({
        roleAccess,
        permissionFlag: PermissionFlagType.ROLES,
      });

    expect(grantsRoles(buildRoleAccess({ canUpdateAllSettings: true }))).toBe(
      true,
    );
    expect(grantsRoles(buildRoleAccess({ canAccessAllTools: true }))).toBe(
      false,
    );
  });

  it('grants tool flags through canAccessAllTools only', () => {
    const grantsAi = (roleAccess: RoleAccess) =>
      isTwentyPermissionFlagGrantedByRoleAccess({
        roleAccess,
        permissionFlag: PermissionFlagType.AI,
      });

    expect(grantsAi(buildRoleAccess({ canAccessAllTools: true }))).toBe(true);
    expect(grantsAi(buildRoleAccess({ canUpdateAllSettings: true }))).toBe(
      false,
    );
  });

  it('grants a flag listed explicitly', () => {
    expect(
      isTwentyPermissionFlagGrantedByRoleAccess({
        roleAccess: buildRoleAccess({
          permissionFlagUniversalIdentifiers: [
            SystemPermissionFlag[PermissionFlagType.AI],
          ],
        }),
        permissionFlag: PermissionFlagType.AI,
      }),
    ).toBe(true);
  });
});

describe('buildRoleAccessFromGrants', () => {
  it('denies the switches the grants leave unset and keys application entries by application', () => {
    expect(
      buildRoleAccessFromGrants({
        grants: {
          canAccessAllTools: true,
          applicationPermissions: [
            {
              applicationUniversalIdentifier: EXA,
              canAccessApplication: true,
              canAccessAllPermissionFlags: false,
            },
          ],
        },
        source: 'runScope',
      }),
    ).toEqual({
      source: 'runScope',
      canUpdateAllSettings: false,
      canAccessAllTools: true,
      canAccessAllApplications: false,
      permissionFlagUniversalIdentifiers: [],
      applicationAccessByUniversalIdentifier: {
        [EXA]: {
          canAccessApplication: true,
          canAccessAllPermissionFlags: false,
        },
      },
    });
  });
});
