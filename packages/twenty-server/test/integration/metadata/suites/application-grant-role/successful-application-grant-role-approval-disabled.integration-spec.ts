import { randomUUID } from 'node:crypto';

import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { approveApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/approve-application-pending-permissions.util';
import {
  findApplicationDefaultRoleId,
  findApplicationGrantRole,
  findRolePermissionSnapshot,
} from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { findApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-pending-permissions.util';
import { installGrantApprovalApplicationVersion } from 'test/integration/metadata/suites/application-grant-role/utils/install-grant-approval-application-version.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

jest.setTimeout(240000);

const APPLICATION_UNIVERSAL_IDENTIFIER = randomUUID();
const REQUESTED_ROLE_UNIVERSAL_IDENTIFIER = randomUUID();

const installVersion = (
  version: string,
  request: Parameters<
    typeof installGrantApprovalApplicationVersion
  >[0]['request'],
) =>
  installGrantApprovalApplicationVersion({
    applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    requestedRoleUniversalIdentifier: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
    version,
    request,
  });

describe('Application grant approval with the feature flag off', () => {
  let applicationId: string;

  beforeAll(async () => {
    jest.useRealTimers();

    await installVersion('1.0.0', {
      recordsPermissions: {
        objects: [
          {
            objectUniversalIdentifier:
              STANDARD_OBJECTS.person.universalIdentifier,
            canReadAllRecords: true,
          },
        ],
      },
    });

    applicationId = await installVersion('2.0.0', {
      recordsPermissions: {
        canReadAllRecords: true,
        objects: [
          {
            objectUniversalIdentifier:
              STANDARD_OBJECTS.company.universalIdentifier,
            canUpdateAllRecords: true,
          },
        ],
      },
      canAccessAllTools: true,
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.VIEWS],
    });
  });

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });

    jest.useFakeTimers();
  });

  it('copies a wider upgrade into the grant', async () => {
    const grant = await findApplicationGrantRole({
      applicationId,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    });

    expect(await findRolePermissionSnapshot(grant!.role.id)).toEqual(
      await findRolePermissionSnapshot(
        await findApplicationDefaultRoleId({ applicationId }),
      ),
    );
  });

  it('has nothing pending', async () => {
    expect(await findApplicationPendingPermissions({ applicationId })).toBe(
      null,
    );
  });

  it('refuses an approval', async () => {
    const { errors } = await approveApplicationPendingPermissions({
      applicationId,
      applicationVersion: '2.0.0',
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({
      errors,
      normalizeMessage: (message) =>
        message.replace(applicationId, '<applicationId>'),
    });
  });
});
