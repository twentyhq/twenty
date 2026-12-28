import { randomUUID } from 'node:crypto';

import { findApplicationGrantRole } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { installGrantApprovalApplicationVersion } from 'test/integration/metadata/suites/application-grant-role/utils/install-grant-approval-application-version.util';
import {
  findRoleManifest,
  findValidationErrorCodes,
  saveRoleManifest,
  withObjectRecordsPermissions,
} from 'test/integration/metadata/suites/application-grant-role/utils/save-application-grant-role.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { type RoleManifest } from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FeatureFlagKey } from 'twenty-shared/types';

import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

jest.setTimeout(240000);

const APPLICATION_UNIVERSAL_IDENTIFIER = randomUUID();
const REQUESTED_ROLE_UNIVERSAL_IDENTIFIER = randomUUID();

const COMPANY = STANDARD_OBJECTS.company.universalIdentifier;
const PERSON = STANDARD_OBJECTS.person.universalIdentifier;

describe('Application grant role admin edits that must fail', () => {
  let grantRole: RoleManifest;

  beforeAll(async () => {
    jest.useRealTimers();

    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
      value: true,
      expectToFail: false,
    });

    const applicationId = await installGrantApprovalApplicationVersion({
      version: '1.0.0',
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      requestedRoleUniversalIdentifier: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
      request: {
        recordsPermissions: {
          canReadAllRecords: true,
          objects: [
            {
              objectUniversalIdentifier: COMPANY,
              canReadAllRecords: true,
              canUpdateAllRecords: true,
            },
          ],
        },
      },
    });

    grantRole = await findRoleManifest(
      (await findApplicationGrantRole({
        applicationId,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      }))!.role.id,
    );
  });

  afterAll(async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
      value: false,
      expectToFail: false,
    });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });
  });

  it('refuses to turn off a permission the app requests on an object', async () => {
    const { errors } = await saveRoleManifest(
      withObjectRecordsPermissions(grantRole, {
        objectUniversalIdentifier: COMPANY,
        canReadAllRecords: true,
        canUpdateAllRecords: false,
      }),
    );

    expect(findValidationErrorCodes(errors)).toContain(
      PermissionsExceptionCode.CANNOT_REMOVE_REQUESTED_APPLICATION_PERMISSION,
    );
  });

  it('refuses to narrow an object the app reaches through a role-wide switch', async () => {
    const { errors } = await saveRoleManifest(
      withObjectRecordsPermissions(grantRole, {
        objectUniversalIdentifier: PERSON,
        canReadAllRecords: false,
      }),
    );

    expect(findValidationErrorCodes(errors)).toContain(
      PermissionsExceptionCode.CANNOT_REMOVE_REQUESTED_APPLICATION_PERMISSION,
    );
  });

  it('refuses to turn off a role-wide switch the app requests', async () => {
    const { errors } = await saveRoleManifest({
      ...grantRole,
      recordsPermissions: {
        ...grantRole.recordsPermissions,
        canReadAllRecords: false,
      },
    });

    expect(findValidationErrorCodes(errors)).toContain(
      PermissionsExceptionCode.CANNOT_REMOVE_REQUESTED_APPLICATION_PERMISSION,
    );
  });

  it('refuses any grant edit while the feature flag is off', async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
      value: false,
      expectToFail: false,
    });

    const { errors } = await saveRoleManifest(
      withObjectRecordsPermissions(grantRole, {
        objectUniversalIdentifier: COMPANY,
        canReadAllRecords: true,
        canUpdateAllRecords: true,
        canSoftDeleteAllRecords: true,
      }),
    );

    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
      value: true,
      expectToFail: false,
    });

    expect(findValidationErrorCodes(errors)).toContain(
      PermissionsExceptionCode.ROLE_NOT_EDITABLE,
    );
  });

  it('refuses edits beyond record permissions', async () => {
    const { errors: flagErrors } = await saveRoleManifest({
      ...grantRole,
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.VIEWS],
    });

    expect(findValidationErrorCodes(flagErrors)).toContain(
      PermissionsExceptionCode.ROLE_NOT_EDITABLE,
    );

    const { errors: labelErrors } = await saveRoleManifest({
      ...grantRole,
      label: 'Renamed grant',
    });

    expect(findValidationErrorCodes(labelErrors)).toContain(
      PermissionsExceptionCode.ROLE_NOT_EDITABLE,
    );
  });
});
