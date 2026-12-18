import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { getRolePermissionFlagsAccessSummary } from '@/settings/roles/role-permissions/permission-flags/utils/getRolePermissionFlagsAccessSummary';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

describe('getRolePermissionFlagsAccessSummary', () => {
  beforeAll(() => {
    dynamicActivate(SOURCE_LOCALE);
  });

  it('includes what Twenty adds later when the switch is on', () => {
    expect(
      getRolePermissionFlagsAccessSummary({
        hasAllAccess: true,
        grantedPermissionFlagCount: 0,
        permissionFlagCount: 12,
      }),
    ).toBe('All, including later ones');
  });

  it('says none when nothing is granted', () => {
    expect(
      getRolePermissionFlagsAccessSummary({
        hasAllAccess: false,
        grantedPermissionFlagCount: 0,
        permissionFlagCount: 12,
      }),
    ).toBe('None');
  });

  it('counts what is granted', () => {
    expect(
      getRolePermissionFlagsAccessSummary({
        hasAllAccess: false,
        grantedPermissionFlagCount: 3,
        permissionFlagCount: 12,
      }),
    ).toBe('3 of 12');
  });
});
