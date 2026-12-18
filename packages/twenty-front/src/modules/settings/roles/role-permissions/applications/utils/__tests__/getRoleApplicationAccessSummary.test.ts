import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { getRoleApplicationAccessSummary } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccessSummary';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const ON_WITH_ALL_PERMISSIONS = {
  canAccessApplication: true,
  canAccessAllPermissionFlags: true,
};

describe('getRoleApplicationAccessSummary', () => {
  beforeAll(() => {
    dynamicActivate(SOURCE_LOCALE);
  });

  it('says off when the role cannot use the app', () => {
    expect(
      getRoleApplicationAccessSummary({
        access: { ...ON_WITH_ALL_PERMISSIONS, canAccessApplication: false },
        grantedPermissionFlagCount: 2,
        permissionFlagCount: 2,
      }),
    ).toBe('Off');
  });

  it('says on for an app without permissions', () => {
    expect(
      getRoleApplicationAccessSummary({
        access: ON_WITH_ALL_PERMISSIONS,
        grantedPermissionFlagCount: 0,
        permissionFlagCount: 0,
      }),
    ).toBe('On');
  });

  it('includes the permissions the app adds later', () => {
    expect(
      getRoleApplicationAccessSummary({
        access: ON_WITH_ALL_PERMISSIONS,
        grantedPermissionFlagCount: 0,
        permissionFlagCount: 3,
      }),
    ).toBe('All, including later ones');
  });

  it('counts the permissions granted one by one', () => {
    expect(
      getRoleApplicationAccessSummary({
        access: {
          ...ON_WITH_ALL_PERMISSIONS,
          canAccessAllPermissionFlags: false,
        },
        grantedPermissionFlagCount: 1,
        permissionFlagCount: 3,
      }),
    ).toBe('1 of 3 permissions');
  });

  it('uses the singular for an app with one permission', () => {
    expect(
      getRoleApplicationAccessSummary({
        access: {
          ...ON_WITH_ALL_PERMISSIONS,
          canAccessAllPermissionFlags: false,
        },
        grantedPermissionFlagCount: 0,
        permissionFlagCount: 1,
      }),
    ).toBe('0 of 1 permission');
  });
});
