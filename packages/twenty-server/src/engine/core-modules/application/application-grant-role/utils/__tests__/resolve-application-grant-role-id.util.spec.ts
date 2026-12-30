import { isDefined } from 'twenty-shared/utils';

import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { resolveApplicationGrantRoleId } from 'src/engine/core-modules/application/application-grant-role/utils/resolve-application-grant-role-id.util';

const APPLICATION_ID = 'application-id';
const WORKSPACE_CUSTOM_APPLICATION_ID = 'workspace-custom-application-id';

const resolve = ({
  applicationId = APPLICATION_ID,
  requestedRoleId = 'requested-role-id',
  sourceType = ApplicationRegistrationSourceType.NPM,
  grantRoleId,
}: {
  applicationId?: string;
  requestedRoleId?: string | null;
  sourceType?: ApplicationRegistrationSourceType;
  grantRoleId?: string;
}) =>
  resolveApplicationGrantRoleId({
    flatApplication: { id: applicationId, requestedRoleId, sourceType },
    workspaceCustomApplicationId: WORKSPACE_CUSTOM_APPLICATION_ID,
    roleIdsByTarget: {
      targetApplicationId: isDefined(grantRoleId)
        ? { [applicationId]: [grantRoleId] }
        : {},
    },
  });

describe('resolveApplicationGrantRoleId', () => {
  it.each([
    ApplicationRegistrationSourceType.NPM,
    ApplicationRegistrationSourceType.TARBALL,
    ApplicationRegistrationSourceType.LOCAL,
  ])('resolves a %s application to its grant', (sourceType) => {
    expect(resolve({ sourceType, grantRoleId: 'grant-role-id' })).toBe(
      'grant-role-id',
    );
  });

  it('resolves twenty-standard to its grant rather than Admin', () => {
    expect(
      resolve({
        applicationId: 'twenty-standard-application-id',
        requestedRoleId: 'admin-role-id',
        sourceType: ApplicationRegistrationSourceType.LOCAL,
        grantRoleId: 'admin-grant-role-id',
      }),
    ).toBe('admin-grant-role-id');
  });

  it('resolves the workspace custom application to its own role', () => {
    expect(
      resolve({
        applicationId: WORKSPACE_CUSTOM_APPLICATION_ID,
        requestedRoleId: 'custom-application-role-id',
      }),
    ).toBe('custom-application-role-id');
  });

  it('resolves an OAuth-only application to its grant, although it requests nothing', () => {
    expect(
      resolve({
        requestedRoleId: null,
        sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
        grantRoleId: 'grant-role-id',
      }),
    ).toBe('grant-role-id');
  });

  it('resolves an application without a requested role to no role, even with a leftover grant', () => {
    expect(
      resolve({ requestedRoleId: null, grantRoleId: 'grant-role-id' }),
    ).toBeUndefined();
  });

  it.each([
    ApplicationRegistrationSourceType.NPM,
    ApplicationRegistrationSourceType.TARBALL,
    ApplicationRegistrationSourceType.LOCAL,
  ])(
    'resolves a %s application without a grant to no role rather than its requested role',
    (sourceType) => {
      expect(resolve({ sourceType })).toBeUndefined();
    },
  );

  it('resolves twenty-standard without a grant to no role', () => {
    expect(
      resolve({
        applicationId: 'twenty-standard-application-id',
        requestedRoleId: 'admin-role-id',
        sourceType: ApplicationRegistrationSourceType.LOCAL,
      }),
    ).toBeUndefined();
  });
});
