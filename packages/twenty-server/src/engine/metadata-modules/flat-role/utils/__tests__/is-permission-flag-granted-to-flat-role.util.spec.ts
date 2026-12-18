import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatRoleApplicationMaps } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application-maps.type';
import { type FlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { isApplicationAuthorizedToFlatRole } from 'src/engine/metadata-modules/flat-role/utils/is-application-authorized-to-flat-role.util';
import { isPermissionFlagGrantedToFlatRole } from 'src/engine/metadata-modules/flat-role/utils/is-permission-flag-granted-to-flat-role.util';

const EXA_APPLICATION_UNIVERSAL_IDENTIFIER = 'exa-application';
const ROLE_APPLICATION_ID = 'role-application-id';

const EXA_TOOL_FLAG = {
  universalIdentifier: 'exa-web-search-flag',
  permissionType: 'tool' as const,
  applicationUniversalIdentifier: EXA_APPLICATION_UNIVERSAL_IDENTIFIER,
};

const TWENTY_SETTINGS_FLAG = {
  universalIdentifier: 'twenty-settings-flag',
  permissionType: 'settings' as const,
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
};

const buildFlatRole = (
  flatRole: Partial<
    Pick<
      FlatRole,
      | 'canUpdateAllSettings'
      | 'canAccessAllTools'
      | 'canAccessAllApplications'
      | 'roleApplicationIds'
    >
  >,
): FlatRole =>
  ({
    id: 'role-id',
    canUpdateAllSettings: false,
    canAccessAllTools: false,
    canAccessAllApplications: false,
    rolePermissionFlagIds: [],
    roleApplicationIds: [],
    ...flatRole,
  }) as unknown as FlatRole;

const buildFlatRoleApplicationMaps = (
  applicationPermission: Pick<
    FlatRoleApplication,
    'canAccessApplication' | 'canAccessAllPermissionFlags'
  >,
): FlatRoleApplicationMaps => ({
  ...createEmptyFlatEntityMaps(),
  byUniversalIdentifier: {
    [ROLE_APPLICATION_ID]: {
      id: ROLE_APPLICATION_ID,
      universalIdentifier: ROLE_APPLICATION_ID,
      authorizedApplicationUniversalIdentifier:
        EXA_APPLICATION_UNIVERSAL_IDENTIFIER,
      ...applicationPermission,
    } as FlatRoleApplication,
  },
  universalIdentifierById: { [ROLE_APPLICATION_ID]: ROLE_APPLICATION_ID },
});

const isGranted = ({
  flatRole,
  permissionFlag = EXA_TOOL_FLAG,
  flatRoleApplicationMaps = createEmptyFlatEntityMaps(),
}: {
  flatRole: FlatRole;
  permissionFlag?: typeof EXA_TOOL_FLAG | typeof TWENTY_SETTINGS_FLAG;
  flatRoleApplicationMaps?: FlatRoleApplicationMaps;
}) =>
  isPermissionFlagGrantedToFlatRole({
    flatRole,
    permissionFlag,
    flatRolePermissionFlagMaps: createEmptyFlatEntityMaps(),
    flatRoleApplicationMaps,
  });

describe('isPermissionFlagGrantedToFlatRole', () => {
  it('grants Twenty flags but not application flags through the role-wide switches', () => {
    const flatRole = buildFlatRole({
      canUpdateAllSettings: true,
      canAccessAllTools: true,
    });

    expect(isGranted({ flatRole, permissionFlag: TWENTY_SETTINGS_FLAG })).toBe(
      true,
    );
    expect(isGranted({ flatRole })).toBe(false);
  });

  it('grants application flags through canAccessAllApplications without an entry', () => {
    expect(
      isGranted({
        flatRole: buildFlatRole({ canAccessAllApplications: true }),
      }),
    ).toBe(true);
    expect(
      isGranted({
        flatRole: buildFlatRole({ canAccessAllApplications: true }),
        permissionFlag: TWENTY_SETTINGS_FLAG,
      }),
    ).toBe(false);
  });

  it('lets the entry take precedence over canAccessAllApplications', () => {
    const flatRole = buildFlatRole({
      canAccessAllApplications: true,
      roleApplicationIds: [ROLE_APPLICATION_ID],
    });

    expect(
      isGranted({
        flatRole,
        flatRoleApplicationMaps: buildFlatRoleApplicationMaps({
          canAccessApplication: true,
          canAccessAllPermissionFlags: false,
        }),
      }),
    ).toBe(false);
    expect(
      isGranted({
        flatRole,
        flatRoleApplicationMaps: buildFlatRoleApplicationMaps({
          canAccessApplication: false,
          canAccessAllPermissionFlags: true,
        }),
      }),
    ).toBe(false);
    expect(
      isGranted({
        flatRole: { ...flatRole, canAccessAllApplications: false },
        flatRoleApplicationMaps: buildFlatRoleApplicationMaps({
          canAccessApplication: true,
          canAccessAllPermissionFlags: true,
        }),
      }),
    ).toBe(true);
  });
});

describe('isApplicationAuthorizedToFlatRole', () => {
  it('follows the entry, or canAccessAllApplications without one', () => {
    expect(
      isApplicationAuthorizedToFlatRole({
        flatRole: buildFlatRole({ canAccessAllApplications: true }),
        applicationUniversalIdentifier: EXA_APPLICATION_UNIVERSAL_IDENTIFIER,
        flatRoleApplicationMaps: createEmptyFlatEntityMaps(),
      }),
    ).toBe(true);
    expect(
      isApplicationAuthorizedToFlatRole({
        flatRole: buildFlatRole({
          canAccessAllApplications: true,
          roleApplicationIds: [ROLE_APPLICATION_ID],
        }),
        applicationUniversalIdentifier: EXA_APPLICATION_UNIVERSAL_IDENTIFIER,
        flatRoleApplicationMaps: buildFlatRoleApplicationMaps({
          canAccessApplication: false,
          canAccessAllPermissionFlags: false,
        }),
      }),
    ).toBe(false);
    expect(
      isApplicationAuthorizedToFlatRole({
        flatRole: buildFlatRole({ roleApplicationIds: [ROLE_APPLICATION_ID] }),
        applicationUniversalIdentifier: EXA_APPLICATION_UNIVERSAL_IDENTIFIER,
        flatRoleApplicationMaps: buildFlatRoleApplicationMaps({
          canAccessApplication: true,
          canAccessAllPermissionFlags: false,
        }),
      }),
    ).toBe(true);
  });
});
