import { isPermissionFlagGrantedByGrants } from 'src/engine/permissions/role/utils/is-permission-flag-granted-by-grants.util';

const EXA_FLAG = {
  universalIdentifier: 'exa-web-search-flag',
  permissionType: 'tool' as const,
};

const NO_GRANTS = {
  canUpdateAllSettings: false,
  canAccessAllTools: false,
  permissionFlagUniversalIdentifiers: [],
};

describe('isPermissionFlagGrantedByGrants', () => {
  it('grants an application flag the role lists', () => {
    expect(
      isPermissionFlagGrantedByGrants({
        permissionFlagGrants: {
          ...NO_GRANTS,
          permissionFlagUniversalIdentifiers: [EXA_FLAG.universalIdentifier],
        },
        permissionFlag: EXA_FLAG,
      }),
    ).toBe(true);
  });

  it('grants an application tool flag through canAccessAllTools', () => {
    expect(
      isPermissionFlagGrantedByGrants({
        permissionFlagGrants: { ...NO_GRANTS, canAccessAllTools: true },
        permissionFlag: EXA_FLAG,
      }),
    ).toBe(true);
  });

  it('does not grant an application tool flag through canUpdateAllSettings', () => {
    expect(
      isPermissionFlagGrantedByGrants({
        permissionFlagGrants: { ...NO_GRANTS, canUpdateAllSettings: true },
        permissionFlag: EXA_FLAG,
      }),
    ).toBe(false);
  });

  it('does not grant a flag the role leaves out', () => {
    expect(
      isPermissionFlagGrantedByGrants({
        permissionFlagGrants: NO_GRANTS,
        permissionFlag: EXA_FLAG,
      }),
    ).toBe(false);
  });
});
