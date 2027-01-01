import { getRequiredApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRequiredApplicationAccess';

const SLACK = { universalIdentifier: 'slack' };
const ALL = { canAccessApplication: true, canAccessAllPermissionFlags: true };
const NONE = {
  canAccessApplication: false,
  canAccessAllPermissionFlags: false,
};

describe('getRequiredApplicationAccess', () => {
  it('requires what the app asks for and was granted', () => {
    expect(
      getRequiredApplicationAccess({
        applicationGrantConstraints: {
          applicationName: 'Lead enricher',
          requestedRole: { canAccessAllApplications: true },
          grantedRole: { canAccessAllApplications: true },
        },
        application: SLACK,
      }),
    ).toEqual(ALL);
  });

  it('requires nothing while the request is pending, or without a request', () => {
    expect(
      getRequiredApplicationAccess({
        applicationGrantConstraints: {
          applicationName: 'Lead enricher',
          requestedRole: { canAccessAllApplications: true },
          grantedRole: {},
        },
        application: SLACK,
      }),
    ).toEqual(NONE);
    expect(
      getRequiredApplicationAccess({
        applicationGrantConstraints: undefined,
        application: SLACK,
      }),
    ).toEqual(NONE);
  });
});
