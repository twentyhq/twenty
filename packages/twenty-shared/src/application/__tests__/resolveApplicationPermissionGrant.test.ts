import { resolveApplicationPermissionGrant } from '@/application/utils/resolveApplicationPermissionGrant';

describe('resolveApplicationPermissionGrant', () => {
  it('should deny an access the grant omits', () => {
    expect(
      resolveApplicationPermissionGrant({
        applicationUniversalIdentifier: 'app',
        canAccessApplication: true,
      }),
    ).toEqual({
      applicationUniversalIdentifier: 'app',
      canAccessApplication: true,
      canAccessAllPermissionFlags: false,
    });
  });
});
