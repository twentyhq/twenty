import { randomUUID } from 'node:crypto';

import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import {
  findGrantObjectPermissionRows,
  findObjectMetadataIdByNameSingular,
  updateGrantRole,
  upsertGrantObjectPermissions,
} from 'test/integration/metadata/suites/application-grant-role/utils/admin-grant-edit.util';
import { approveApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/approve-application-pending-permissions.util';
import {
  findApplicationGrantRole,
  findApplicationIdByUniversalIdentifier,
} from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { findApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-pending-permissions.util';
import { setApplicationGrantApprovalEnabled } from 'test/integration/metadata/suites/application-grant-role/utils/set-application-grant-approval-enabled.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { uploadAppTarball } from 'test/integration/metadata/suites/application/utils/upload-app-tarball.util';
import { generateApplicationAccessToken } from 'test/integration/utils/generate-application-access-token.util';
import {
  type ObjectRecordsPermissionsManifest,
  type RoleManifest,
} from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

jest.setTimeout(240000);

const APPLICATION_UNIVERSAL_IDENTIFIER = randomUUID();
const REQUESTED_ROLE_UNIVERSAL_IDENTIFIER = randomUUID();

const read = (objectUniversalIdentifier: string) =>
  ({
    objectUniversalIdentifier,
    canReadAllRecords: true,
  }) satisfies ObjectRecordsPermissionsManifest;

const PERSON_READ = read(STANDARD_OBJECTS.person.universalIdentifier);
const COMPANY_READ = read(STANDARD_OBJECTS.company.universalIdentifier);
const OPPORTUNITY_READ = read(STANDARD_OBJECTS.opportunity.universalIdentifier);
const NOTE_READ = read(STANDARD_OBJECTS.note.universalIdentifier);

const buildRequestedRole = (
  objects: ObjectRecordsPermissionsManifest[],
): RoleManifest => ({
  universalIdentifier: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
  label: 'Admin edits requested role',
  canBeAssignedToUsers: false,
  canBeAssignedToApiKeys: false,
  canBeAssignedToAgents: false,
  recordsPermissions: { objects },
});

const uploadAndInstallVersion = async (
  version: string,
  objects: ObjectRecordsPermissionsManifest[],
) => {
  const tarball = await createAppTarball({
    'manifest.json': JSON.stringify(
      buildBaseManifest({
        appId: APPLICATION_UNIVERSAL_IDENTIFIER,
        roleId: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
        overrides: { roles: [buildRequestedRole(objects)] },
      }),
    ),
    'package.json': JSON.stringify({
      name: `test-application-admin-edits-${APPLICATION_UNIVERSAL_IDENTIFIER}`,
      version,
    }),
  });

  const { errors: uploadErrors } = await uploadAppTarball({
    tarballBuffer: tarball,
    universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  });

  expect(uploadErrors).toBeUndefined();

  const { errors: installErrors } = await installApplication({
    input: { universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER, version },
    expectToFail: false,
  });

  expect(installErrors).toBeUndefined();
};

describe('Admin additions to an application grant', () => {
  let applicationId: string;
  let applicationToken: string;
  let grantRoleId: string;
  let petObjectMetadataId: string;
  let companyObjectMetadataId: string;
  let noteObjectMetadataId: string;

  const findRow = async (objectMetadataId: string) =>
    (await findGrantObjectPermissionRows(grantRoleId)).find(
      (row) => row.objectMetadataId === objectMetadataId,
    );

  const findManyAsApplication = async (
    objectMetadataSingularName: string,
    objectMetadataPluralName: string,
  ) => {
    const response = await makeGraphqlApiRequest(
      findManyOperationFactory({
        objectMetadataSingularName,
        objectMetadataPluralName,
        gqlFields: 'id',
        first: 5,
      }),
      applicationToken,
    );

    return { data: response.body.data, errors: response.body.errors };
  };

  beforeAll(async () => {
    jest.useRealTimers();
    await setApplicationGrantApprovalEnabled(true);

    await uploadAndInstallVersion('1.0.0', [PERSON_READ, COMPANY_READ]);

    applicationId = (await findApplicationIdByUniversalIdentifier({
      universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    }))!;

    applicationToken = await generateApplicationAccessToken({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId,
    });

    grantRoleId = (await findApplicationGrantRole({
      applicationId,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    }))!.role.id;

    petObjectMetadataId = await findObjectMetadataIdByNameSingular('pet');
    companyObjectMetadataId =
      await findObjectMetadataIdByNameSingular('company');
    noteObjectMetadataId = await findObjectMetadataIdByNameSingular('note');
  });

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });
    await setApplicationGrantApprovalEnabled(false);
    jest.useFakeTimers();
  });

  it('refuses the app a custom object it did not ask for', async () => {
    const { errors } = await findManyAsApplication('pet', 'pets');

    expect(errors).toBeDefined();
  });

  it('lets an admin add the custom object with create and update, and the app reads it', async () => {
    const { errors } = await upsertGrantObjectPermissions({
      roleId: grantRoleId,
      objectPermissions: [
        {
          objectMetadataId: petObjectMetadataId,
          canReadObjectRecords: true,
          canCreateObjectRecords: true,
          canUpdateObjectRecords: false,
        },
      ],
    });

    expect(errors).toBeUndefined();
    expect(await findRow(petObjectMetadataId)).toMatchObject({
      canReadObjectRecords: true,
      canCreateObjectRecords: true,
      canUpdateObjectRecords: false,
    });

    const { data, errors: readErrors } = await findManyAsApplication(
      'pet',
      'pets',
    );

    expect(readErrors).toBeUndefined();
    expect(data.pets.edges.length).toBeGreaterThan(0);
  });

  it('lets an admin turn on a workspace-wide toggle the app did not ask for', async () => {
    const { errors } = await updateGrantRole({
      roleId: grantRoleId,
      update: { canReadAllObjectRecords: true },
    });

    expect(errors).toBeUndefined();

    const { errors: revertErrors } = await updateGrantRole({
      roleId: grantRoleId,
      update: { canReadAllObjectRecords: false },
    });

    expect(revertErrors).toBeUndefined();
  });

  it('lets an admin add an object a later version will ask for', async () => {
    const { errors } = await upsertGrantObjectPermissions({
      roleId: grantRoleId,
      objectPermissions: [
        { objectMetadataId: noteObjectMetadataId, canReadObjectRecords: true },
      ],
    });

    expect(errors).toBeUndefined();
  });

  describe('an upgrade after the admin edits', () => {
    beforeAll(async () => {
      await uploadAndInstallVersion('2.0.0', [
        PERSON_READ,
        OPPORTUNITY_READ,
        NOTE_READ,
      ]);
    });

    it('keeps the custom object the admin added', async () => {
      expect(await findRow(petObjectMetadataId)).toMatchObject({
        canReadObjectRecords: true,
        canCreateObjectRecords: true,
      });

      const { errors } = await findManyAsApplication('pet', 'pets');

      expect(errors).toBeUndefined();
    });

    it('removes only what the new version dropped', async () => {
      expect(
        (await findRow(companyObjectMetadataId))?.canReadObjectRecords,
      ).not.toBe(true);

      const { errors } = await findManyAsApplication('company', 'companies');

      expect(errors).toBeDefined();
    });

    it('holds the wider request as pending, except what the admin already granted', async () => {
      const pendingPermissions = await findApplicationPendingPermissions({
        applicationId,
      });

      expect(
        pendingPermissions?.recordsPermissions.objects.map(
          ({ objectUniversalIdentifier }) => objectUniversalIdentifier,
        ),
      ).toEqual([STANDARD_OBJECTS.opportunity.universalIdentifier]);

      const { errors } = await findManyAsApplication(
        'opportunity',
        'opportunities',
      );

      expect(errors).toBeDefined();
    });

    it('keeps the admin additions when an admin approves', async () => {
      await approveApplicationPendingPermissions({
        applicationId,
        applicationVersion: '2.0.0',
      });

      expect(await findApplicationPendingPermissions({ applicationId })).toBe(
        null,
      );
      expect(await findRow(petObjectMetadataId)).toMatchObject({
        canReadObjectRecords: true,
        canCreateObjectRecords: true,
      });

      const { errors } = await findManyAsApplication(
        'opportunity',
        'opportunities',
      );

      expect(errors).toBeUndefined();
    });
  });
});
