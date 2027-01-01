import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { type UniversalFlatRoleApplication } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-application.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { getGrantRoleRequestedApplicationAccessErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-grant-role-requested-application-access-errors.util';

const SLACK = 'slack-universal-identifier';
const ALLOWED = {
  canAccessApplication: true,
  canAccessAllPermissionFlags: true,
};
const BLOCKED = {
  canAccessApplication: false,
  canAccessAllPermissionFlags: false,
};

const buildRequestedRole = (role: Partial<UniversalFlatRole>) =>
  ({
    canAccessAllApplications: false,
    roleApplicationUniversalIdentifiers: [],
    ...role,
  }) as unknown as UniversalFlatRole;

const requestsSlack = buildRequestedRole({
  roleApplicationUniversalIdentifiers: ['requested-slack'],
});

const flatRoleApplicationMaps = {
  byUniversalIdentifier: {
    'requested-slack': {
      universalIdentifier: 'requested-slack',
      authorizedApplicationUniversalIdentifier: SLACK,
      ...ALLOWED,
    },
  },
} as unknown as UniversalFlatEntityMaps<UniversalFlatRoleApplication>;

const countErrors = (
  args: Partial<
    Parameters<typeof getGrantRoleRequestedApplicationAccessErrors>[0]
  >,
) =>
  getGrantRoleRequestedApplicationAccessErrors({
    requestedFlatRole: requestsSlack,
    flatRoleApplicationMaps,
    grantFlatRole: { canAccessAllApplications: false },
    authorizedApplicationUniversalIdentifier: SLACK,
    fromAccess: ALLOWED,
    toAccess: BLOCKED,
    ...args,
  }).length;

describe('getGrantRoleRequestedApplicationAccessErrors', () => {
  it('refuses to block an application the app requests', () => {
    expect(countErrors({})).toBe(1);
  });

  it('refuses to delete a requested entry while the role-wide switch covers it', () => {
    expect(
      countErrors({
        toAccess: undefined,
        grantFlatRole: { canAccessAllApplications: true },
      }),
    ).toBe(1);
  });

  it('refuses to block one application when the app requests all of them', () => {
    expect(
      countErrors({
        requestedFlatRole: buildRequestedRole({
          canAccessAllApplications: true,
        }),
        grantFlatRole: { canAccessAllApplications: true },
        fromAccess: undefined,
      }),
    ).toBe(1);
  });

  it('allows a change while the requested access is still pending', () => {
    expect(countErrors({ fromAccess: BLOCKED })).toBe(0);
  });

  it('allows blocking an application the app does not request', () => {
    expect(countErrors({ requestedFlatRole: buildRequestedRole({}) })).toBe(0);
    expect(countErrors({ requestedFlatRole: undefined })).toBe(0);
  });
});
