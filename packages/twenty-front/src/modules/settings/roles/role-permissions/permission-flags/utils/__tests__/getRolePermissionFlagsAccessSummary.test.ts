import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { getRolePermissionFlagsAccessSummary } from '@/settings/roles/role-permissions/permission-flags/utils/getRolePermissionFlagsAccessSummary';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const ACCESS_WITHOUT_ALL_PERMISSIONS = {
  canAccessApplication: true,
  canAccessAllPermissionFlags: false,
};

describe('getRolePermissionFlagsAccessSummary', () => {
  beforeAll(() => {
    dynamicActivate(SOURCE_LOCALE);
  });

  it('says off when the role cannot use the app', () => {
    expect(
      getRolePermissionFlagsAccessSummary({
        access: {
          canAccessApplication: false,
          canAccessAllPermissionFlags: true,
        },
        grantedPermissionFlagCount: 2,
        permissionFlagCount: 2,
      }),
    ).toBe('Off');
  });

  it('includes what is added later when every permission is given', () => {
    expect(
      getRolePermissionFlagsAccessSummary({
        access: {
          canAccessApplication: true,
          canAccessAllPermissionFlags: true,
        },
        grantedPermissionFlagCount: 0,
        permissionFlagCount: 12,
      }),
    ).toBe('All, including later ones');
  });

  it('says on for an app without permissions', () => {
    expect(
      getRolePermissionFlagsAccessSummary({
        access: ACCESS_WITHOUT_ALL_PERMISSIONS,
        grantedPermissionFlagCount: 0,
        permissionFlagCount: 0,
      }),
    ).toBe('On');
  });

  it('says none when nothing is granted', () => {
    expect(
      getRolePermissionFlagsAccessSummary({
        access: ACCESS_WITHOUT_ALL_PERMISSIONS,
        grantedPermissionFlagCount: 0,
        permissionFlagCount: 12,
      }),
    ).toBe('None');
  });

  it('counts what is granted', () => {
    expect(
      getRolePermissionFlagsAccessSummary({
        access: ACCESS_WITHOUT_ALL_PERMISSIONS,
        grantedPermissionFlagCount: 3,
        permissionFlagCount: 12,
      }),
    ).toBe('3 of 12');
  });
});
