import { getRoleWithPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRoleWithPermissionFlags';

describe('getRoleWithPermissionFlags', () => {
  it('grants and removes flags, keeping the ones it was not asked to change', () => {
    const role = {
      permissionFlagUniversalIdentifiers: ['flag-from-a-newer-server', 'email'],
    };

    const grantedRole = getRoleWithPermissionFlags({
      role,
      changeableUniversalIdentifiers: ['http-request'],
      grantedUniversalIdentifiers: ['http-request'],
    });

    expect(grantedRole.permissionFlagUniversalIdentifiers).toEqual([
      'flag-from-a-newer-server',
      'email',
      'http-request',
    ]);
    expect(
      getRoleWithPermissionFlags({
        role: grantedRole,
        changeableUniversalIdentifiers: ['email'],
        grantedUniversalIdentifiers: [],
      }).permissionFlagUniversalIdentifiers,
    ).toEqual(['flag-from-a-newer-server', 'http-request']);
  });
});
