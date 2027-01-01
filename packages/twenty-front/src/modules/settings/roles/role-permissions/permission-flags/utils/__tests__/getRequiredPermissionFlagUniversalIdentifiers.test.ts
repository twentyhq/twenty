import { getRequiredPermissionFlagUniversalIdentifiers } from '@/settings/roles/role-permissions/permission-flags/utils/getRequiredPermissionFlagUniversalIdentifiers';

describe('getRequiredPermissionFlagUniversalIdentifiers', () => {
  it('keeps the requested flags that were granted', () => {
    expect(
      getRequiredPermissionFlagUniversalIdentifiers({
        applicationName: 'Lead enricher',
        requestedRole: {
          permissionFlagUniversalIdentifiers: ['granted', 'pending'],
        },
        grantedRole: {
          permissionFlagUniversalIdentifiers: ['granted', 'added-by-admin'],
        },
      }),
    ).toEqual(['granted']);
  });

  it('requires nothing for a role that is not the grant of an app', () => {
    expect(getRequiredPermissionFlagUniversalIdentifiers(undefined)).toEqual(
      [],
    );
  });
});
