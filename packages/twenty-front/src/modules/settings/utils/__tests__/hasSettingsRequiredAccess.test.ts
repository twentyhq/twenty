import { hasSettingsRequiredAccess } from '@/settings/utils/hasSettingsRequiredAccess';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { buildRecordFromKeysWithSameValue } from '~/utils/array/buildRecordFromKeysWithSameValue';

const permissionFlagMap = {
  ...buildRecordFromKeysWithSameValue(Object.values(PermissionFlagType), false),
  [PermissionFlagType.SECURITY]: true,
};

const impersonatingAdmin = {
  canAccessFullAdminPanel: false,
  canImpersonate: true,
};

describe('hasSettingsRequiredAccess', () => {
  it('should grant access when nothing is required', () => {
    expect(
      hasSettingsRequiredAccess({ permissionFlagMap, currentUser: null }),
    ).toBe(true);
  });

  it('should grant access when the member has the required permission', () => {
    expect(
      hasSettingsRequiredAccess({
        requiredAccess: { permissionFlag: PermissionFlagType.SECURITY },
        permissionFlagMap,
        currentUser: null,
      }),
    ).toBe(true);
  });

  it('should deny access when the member lacks the required permission', () => {
    expect(
      hasSettingsRequiredAccess({
        requiredAccess: { permissionFlag: PermissionFlagType.ROLES },
        permissionFlagMap,
        currentUser: null,
      }),
    ).toBe(false);
  });

  it('should grant access when the user has the required right', () => {
    expect(
      hasSettingsRequiredAccess({
        requiredAccess: { serverAdminPermission: 'canImpersonate' },
        permissionFlagMap,
        currentUser: impersonatingAdmin,
      }),
    ).toBe(true);
  });

  it('should deny access when the user lacks the required right or is not loaded', () => {
    expect(
      hasSettingsRequiredAccess({
        requiredAccess: { serverAdminPermission: 'canAccessFullAdminPanel' },
        permissionFlagMap,
        currentUser: impersonatingAdmin,
      }),
    ).toBe(false);
    expect(
      hasSettingsRequiredAccess({
        requiredAccess: { serverAdminPermission: 'canImpersonate' },
        permissionFlagMap,
        currentUser: null,
      }),
    ).toBe(false);
  });
});
