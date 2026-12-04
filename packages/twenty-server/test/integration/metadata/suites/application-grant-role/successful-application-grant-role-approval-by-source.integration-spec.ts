import { randomUUID } from 'node:crypto';

import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperation } from 'test/integration/graphql/utils/destroy-one-operation.util';
import { findOneOperation } from 'test/integration/graphql/utils/find-one-operation.util';
import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { approveApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/approve-application-pending-permissions.util';
import {
  findApplicationDefaultRoleId,
  findApplicationGrantRole,
  findApplicationIdByUniversalIdentifier,
  findRolePermissionSnapshot,
} from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { findApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-pending-permissions.util';
import { buildGrantApprovalManifest } from 'test/integration/metadata/suites/application-grant-role/utils/build-grant-approval-manifest.util';
import { type GrantApprovalRoleRequest } from 'test/integration/metadata/suites/application-grant-role/utils/grant-approval-role-request.type';
import { installGrantApprovalApplicationVersion } from 'test/integration/metadata/suites/application-grant-role/utils/install-grant-approval-application-version.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findApplicationRegistrationByUniversalIdentifier } from 'test/integration/metadata/suites/application/utils/find-application-registration-by-universal-identifier.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { updateAdminApplicationRegistration } from 'test/integration/metadata/suites/application/utils/update-admin-application-registration.util';
import { generateApplicationAccessToken } from 'test/integration/utils/generate-application-access-token.util';
import { setApplicationGrantApprovalEnabled } from 'test/integration/metadata/suites/application-grant-role/utils/set-application-grant-approval-enabled.util';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { ApplicationRecordsPermission } from 'src/engine/core-modules/application/application-grant-role/enums/application-records-permission.enum';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

jest.setTimeout(240000);

const NARROW_REQUEST: GrantApprovalRoleRequest = {
  recordsPermissions: {
    objects: [
      {
        objectUniversalIdentifier: STANDARD_OBJECTS.person.universalIdentifier,
        canReadAllRecords: true,
      },
    ],
  },
};

const WIDE_REQUEST: GrantApprovalRoleRequest = {
  recordsPermissions: { canReadAllRecords: true, objects: [] },
};

const expectGrantToMatchRequest = async (applicationId: string) => {
  const grant = await findApplicationGrantRole({
    applicationId,
    workspaceId: SEED_APPLE_WORKSPACE_ID,
  });

  expect(await findRolePermissionSnapshot(grant!.role.id)).toEqual(
    await findRolePermissionSnapshot(
      await findApplicationDefaultRoleId({ applicationId }),
    ),
  );
};

describe('Application grant approval by source', () => {
  beforeAll(async () => {
    await setApplicationGrantApprovalEnabled(true);
  });

  afterAll(async () => {
    await setApplicationGrantApprovalEnabled(false);
  });

  beforeAll(() => {
    jest.useRealTimers();
  });

  afterAll(() => {
    jest.useFakeTimers();
  });

  describe('a LOCAL application', () => {
    const applicationUniversalIdentifier = randomUUID();
    const requestedRoleUniversalIdentifier = randomUUID();

    const sync = (request: GrantApprovalRoleRequest) =>
      syncApplication({
        manifest: buildGrantApprovalManifest({
          applicationUniversalIdentifier,
          requestedRoleUniversalIdentifier,
          request,
        }),
        expectToFail: false,
      });

    afterAll(async () => {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier,
      });
    });

    it('is never pending: its grant follows a wider request', async () => {
      await setupApplicationForSync({
        applicationUniversalIdentifier,
        name: 'Grant approval LOCAL application',
        description: 'LOCAL application whose grant follows its request',
        sourcePath: `test-application-grant-approval-${applicationUniversalIdentifier}`,
      });

      await sync(NARROW_REQUEST);
      await sync(WIDE_REQUEST);

      const applicationId = (await findApplicationIdByUniversalIdentifier({
        universalIdentifier: applicationUniversalIdentifier,
      }))!;

      expect(await findApplicationPendingPermissions({ applicationId })).toBe(
        null,
      );
      await expectGrantToMatchRequest(applicationId);
    });
  });

  describe('tarball applications', () => {
    const applicationUniversalIdentifiers: string[] = [];

    afterAll(async () => {
      for (const applicationUniversalIdentifier of applicationUniversalIdentifiers) {
        await cleanupApplicationAndAppRegistration({
          applicationUniversalIdentifier,
        });
      }
    });

    it('copies a wide request into the grant on install', async () => {
      const applicationUniversalIdentifier = randomUUID();

      applicationUniversalIdentifiers.push(applicationUniversalIdentifier);

      const applicationId = await installGrantApprovalApplicationVersion({
        applicationUniversalIdentifier,
        requestedRoleUniversalIdentifier: randomUUID(),
        version: '1.0.0',
        request: WIDE_REQUEST,
      });

      expect(await findApplicationPendingPermissions({ applicationId })).toBe(
        null,
      );
      await expectGrantToMatchRequest(applicationId);
    });

    it('keeps a wider upgrade of a pre-installed application pending', async () => {
      const applicationUniversalIdentifier = randomUUID();
      const requestedRoleUniversalIdentifier = randomUUID();

      applicationUniversalIdentifiers.push(applicationUniversalIdentifier);

      await installGrantApprovalApplicationVersion({
        applicationUniversalIdentifier,
        requestedRoleUniversalIdentifier,
        version: '1.0.0',
        request: NARROW_REQUEST,
      });

      const registration =
        await findApplicationRegistrationByUniversalIdentifier({
          universalIdentifier: applicationUniversalIdentifier,
        });

      await updateAdminApplicationRegistration({
        id: registration!.id,
        update: { isPreInstalled: true },
        expectToFail: false,
      });

      const applicationId = await installGrantApprovalApplicationVersion({
        applicationUniversalIdentifier,
        requestedRoleUniversalIdentifier,
        version: '2.0.0',
        request: WIDE_REQUEST,
      });

      expect(
        await findApplicationPendingPermissions({ applicationId }),
      ).toMatchObject({
        recordsPermissions: {
          allRecords: [ApplicationRecordsPermission.CAN_READ_ALL_RECORDS],
        },
      });
    });

    it('keeps a wide request pending after an upgrade that had no requested role', async () => {
      const applicationUniversalIdentifier = randomUUID();
      const requestedRoleUniversalIdentifier = randomUUID();

      applicationUniversalIdentifiers.push(applicationUniversalIdentifier);

      const applicationId = await installGrantApprovalApplicationVersion({
        applicationUniversalIdentifier,
        requestedRoleUniversalIdentifier,
        version: '1.0.0',
        request: NARROW_REQUEST,
      });

      await installGrantApprovalApplicationVersion({
        applicationUniversalIdentifier,
        requestedRoleUniversalIdentifier,
        version: '2.0.0',
        request: null,
      });

      expect(
        await findApplicationGrantRole({
          applicationId,
          workspaceId: SEED_APPLE_WORKSPACE_ID,
        }),
      ).toBeUndefined();

      await installGrantApprovalApplicationVersion({
        applicationUniversalIdentifier,
        requestedRoleUniversalIdentifier,
        version: '3.0.0',
        request: {
          ...WIDE_REQUEST,
          permissionFlagUniversalIdentifiers: [SystemPermissionFlag.VIEWS],
        },
      });

      expect(
        await findApplicationPendingPermissions({ applicationId }),
      ).toMatchObject({
        recordsPermissions: {
          allRecords: [ApplicationRecordsPermission.CAN_READ_ALL_RECORDS],
        },
        permissionFlagUniversalIdentifiers: [SystemPermissionFlag.VIEWS],
      });

      const grant = await findApplicationGrantRole({
        applicationId,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      });
      const grantSnapshot = await findRolePermissionSnapshot(grant!.role.id);

      expect(grantSnapshot.switches.canReadAllObjectRecords).toBe(false);
      expect(grantSnapshot.permissionFlags).toEqual([]);
    });

    it('keeps reading an object pending when an upgrade drops its refusal under read-all', async () => {
      const applicationUniversalIdentifier = randomUUID();
      const requestedRoleUniversalIdentifier = randomUUID();

      applicationUniversalIdentifiers.push(applicationUniversalIdentifier);

      const applicationId = await installGrantApprovalApplicationVersion({
        applicationUniversalIdentifier,
        requestedRoleUniversalIdentifier,
        version: '1.0.0',
        request: {
          recordsPermissions: {
            canReadAllRecords: true,
            objects: [
              {
                objectUniversalIdentifier:
                  STANDARD_OBJECTS.company.universalIdentifier,
                canReadAllRecords: false,
              },
            ],
          },
        },
      });

      const applicationToken = await generateApplicationAccessToken({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId,
      });

      const { data: companyData } = await createOneOperation({
        objectMetadataSingularName: 'company',
        input: { name: `Grant approval refused company ${randomUUID()}` },
        expectToFail: false,
      });
      const companyId = companyData.createOneResponse.id;

      const readCompany = (expectToFail: boolean) =>
        findOneOperation({
          objectMetadataSingularName: 'company',
          gqlFields: 'id',
          filter: { id: { eq: companyId } },
          token: applicationToken,
          expectToFail,
        });

      try {
        await installGrantApprovalApplicationVersion({
          applicationUniversalIdentifier,
          requestedRoleUniversalIdentifier,
          version: '2.0.0',
          request: WIDE_REQUEST,
        });

        expect(
          await findApplicationPendingPermissions({ applicationId }),
        ).toMatchObject({
          recordsPermissions: {
            allRecords: [],
            objects: [
              {
                objectUniversalIdentifier:
                  STANDARD_OBJECTS.company.universalIdentifier,
                recordsPermissions: [
                  ApplicationRecordsPermission.CAN_READ_ALL_RECORDS,
                ],
              },
            ],
          },
        });

        const { errors: refusedErrors } = await readCompany(true);

        expectOneNotInternalServerErrorSnapshot({ errors: refusedErrors });

        await approveApplicationPendingPermissions({
          applicationId,
          applicationVersion: '2.0.0',
        });

        expect(await findApplicationPendingPermissions({ applicationId })).toBe(
          null,
        );

        const { data, errors } = await readCompany(false);

        expect(errors).toBeUndefined();
        expect(data.findResponse).toEqual({ id: companyId });
      } finally {
        await destroyOneOperation({
          objectMetadataSingularName: 'company',
          recordId: companyId,
        });
      }
    });
  });
});
