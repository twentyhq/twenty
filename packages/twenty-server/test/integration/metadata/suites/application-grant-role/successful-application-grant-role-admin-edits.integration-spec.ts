import { randomUUID } from 'node:crypto';

import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperation } from 'test/integration/graphql/utils/destroy-one-operation.util';
import { findOneOperation } from 'test/integration/graphql/utils/find-one-operation.util';
import { approveApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/approve-application-pending-permissions.util';
import { findApplicationGrantRole } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { installGrantApprovalApplicationVersion } from 'test/integration/metadata/suites/application-grant-role/utils/install-grant-approval-application-version.util';
import {
  findRoleManifest,
  saveRoleManifest,
  withObjectRecordsPermissions,
} from 'test/integration/metadata/suites/application-grant-role/utils/save-application-grant-role.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { generateApplicationAccessToken } from 'test/integration/utils/generate-application-access-token.util';
import {
  isGranted,
  resolveEffectiveGrants,
  type ObjectRecordsPermissionsManifest,
  type RoleManifest,
} from 'twenty-shared/application';
import {
  SystemPermissionFlag,
  TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FeatureFlagKey } from 'twenty-shared/types';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

jest.setTimeout(240000);

const APPLICATION_UNIVERSAL_IDENTIFIER = randomUUID();
const REQUESTED_ROLE_UNIVERSAL_IDENTIFIER = randomUUID();

const WORKFLOW_ACTIONS = [
  TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER['workflow.read'],
  TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER['workflow.run'],
];

const read = (
  objectUniversalIdentifier: string,
): ObjectRecordsPermissionsManifest => ({
  objectUniversalIdentifier,
  canReadAllRecords: true,
});

const COMPANY = STANDARD_OBJECTS.company.universalIdentifier;
const PERSON = STANDARD_OBJECTS.person.universalIdentifier;
const OPPORTUNITY = STANDARD_OBJECTS.opportunity.universalIdentifier;

const installVersion = (
  version: string,
  objects: ObjectRecordsPermissionsManifest[],
) =>
  installGrantApprovalApplicationVersion({
    version,
    applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    requestedRoleUniversalIdentifier: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
    request: { recordsPermissions: { objects } },
  });

const canRead = (role: RoleManifest, objectUniversalIdentifier: string) =>
  isGranted({
    effectiveGrants: resolveEffectiveGrants({ grants: role }),
    grant: {
      type: 'OBJECT_RECORDS',
      objectUniversalIdentifier,
      action: 'canReadAllRecords',
    },
  });

describe('Application grant role admin edits', () => {
  let applicationId: string;
  let grantRoleId: string;
  let personId: string;

  const expectAdminAccessAdditions = async () => {
    const grantRole = await findRoleManifest(grantRoleId);

    expect(
      [...(grantRole.permissionFlagUniversalIdentifiers ?? [])].sort(),
    ).toEqual([SystemPermissionFlag.VIEWS, ...WORKFLOW_ACTIONS].sort());
    expect(grantRole).toMatchObject({
      canAccessAllTools: true,
      canAccessAllApplications: true,
      canUpdateAllSettings: false,
      applicationPermissions: [
        {
          applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
          canAccessApplication: false,
          canAccessAllPermissionFlags: false,
        },
      ],
    });
  };

  beforeAll(async () => {
    jest.useRealTimers();

    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
      value: true,
      expectToFail: false,
    });

    applicationId = await installVersion('1.0.0', [read(COMPANY)]);

    grantRoleId = (await findApplicationGrantRole({
      applicationId,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    }))!.role.id;

    const { data } = await createOneOperation({
      objectMetadataSingularName: 'person',
      input: { name: { firstName: 'Grant', lastName: randomUUID() } },
      expectToFail: false,
    });

    personId = data.createOneResponse.id;
  });

  afterAll(async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
      value: false,
      expectToFail: false,
    });
    await destroyOneOperation({
      objectMetadataSingularName: 'person',
      recordId: personId,
    });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });
  });

  it('lets an admin extend the grant to an object the app did not request', async () => {
    const findPersonWithApplicationToken = async (expectToFail: boolean) =>
      findOneOperation({
        objectMetadataSingularName: 'person',
        gqlFields: 'id',
        filter: { id: { eq: personId } },
        token: await generateApplicationAccessToken({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          applicationId,
        }),
        expectToFail,
      });

    expect((await findPersonWithApplicationToken(true)).errors).toBeDefined();

    const { errors } = await saveRoleManifest(
      withObjectRecordsPermissions(
        await findRoleManifest(grantRoleId),
        read(PERSON),
      ),
    );

    expect(errors).toBeUndefined();

    const grantRole = await findRoleManifest(grantRoleId);

    expect(canRead(grantRole, COMPANY)).toBe(true);
    expect(canRead(grantRole, PERSON)).toBe(true);

    const { data, errors: readErrors } =
      await findPersonWithApplicationToken(false);

    expect(readErrors).toBeUndefined();
    expect(data.findResponse.id).toBe(personId);
  });

  it('lets an admin add settings, actions and apps', async () => {
    const grantRole = await findRoleManifest(grantRoleId);
    const { errors } = await saveRoleManifest({
      ...grantRole,
      canAccessAllTools: true,
      canAccessAllApplications: true,
      permissionFlagUniversalIdentifiers: [
        SystemPermissionFlag.VIEWS,
        TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER.WORKFLOWS,
      ],
      applicationPermissions: [
        {
          applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
          canAccessApplication: false,
          canAccessAllPermissionFlags: false,
        },
      ],
    });

    expect(errors).toBeUndefined();

    const { errors: splitErrors } = await saveRoleManifest({
      ...(await findRoleManifest(grantRoleId)),
      permissionFlagUniversalIdentifiers: [
        SystemPermissionFlag.VIEWS,
        ...WORKFLOW_ACTIONS,
      ],
    });

    expect(splitErrors).toBeUndefined();
    await expectAdminAccessAdditions();
  });

  it('keeps the admin addition when an upgrade asks for more, until approved', async () => {
    await installVersion('2.0.0', [read(COMPANY), read(OPPORTUNITY)]);

    const grantRole = await findRoleManifest(grantRoleId);

    expect(canRead(grantRole, PERSON)).toBe(true);
    expect(canRead(grantRole, OPPORTUNITY)).toBe(false);
    await expectAdminAccessAdditions();

    await approveApplicationPendingPermissions({
      applicationId,
      applicationVersion: '2.0.0',
    });

    await expectAdminAccessAdditions();

    const approvedGrantRole = await findRoleManifest(grantRoleId);

    expect(canRead(approvedGrantRole, PERSON)).toBe(true);
    expect(canRead(approvedGrantRole, OPPORTUNITY)).toBe(true);
  });

  it('removes only what the app drops on upgrade', async () => {
    await installVersion('3.0.0', [read(OPPORTUNITY)]);

    const grantRole = await findRoleManifest(grantRoleId);

    expect(canRead(grantRole, COMPANY)).toBe(false);
    expect(canRead(grantRole, OPPORTUNITY)).toBe(true);
    expect(canRead(grantRole, PERSON)).toBe(true);
  });

  it('keeps the admin additions on upgrade while the flag is off', async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
      value: false,
      expectToFail: false,
    });

    await installVersion('4.0.0', [read(OPPORTUNITY)]);

    const grantRole = await findRoleManifest(grantRoleId);

    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
      value: true,
      expectToFail: false,
    });

    expect(canRead(grantRole, OPPORTUNITY)).toBe(true);
    expect(canRead(grantRole, PERSON)).toBe(true);
  });
});
