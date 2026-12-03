import { randomUUID } from 'node:crypto';

import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperation } from 'test/integration/graphql/utils/destroy-one-operation.util';
import { findOneOperation } from 'test/integration/graphql/utils/find-one-operation.util';
import { approveApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/approve-application-pending-permissions.util';
import {
  findApplicationDefaultRoleId,
  findApplicationGrantRole,
  findApplicationIdByUniversalIdentifier,
  findRolePermissionSnapshot,
} from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { findApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-pending-permissions.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { findApplicationRegistrationByUniversalIdentifier } from 'test/integration/metadata/suites/application/utils/find-application-registration-by-universal-identifier.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { updateAdminApplicationRegistration } from 'test/integration/metadata/suites/application/utils/update-admin-application-registration.util';
import { uploadAppTarball } from 'test/integration/metadata/suites/application/utils/upload-app-tarball.util';
import { generateApplicationAccessToken } from 'test/integration/utils/generate-application-access-token.util';
import { type RoleManifest } from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

jest.setTimeout(240000);

type RoleRequest = Pick<RoleManifest, 'recordsPermissions'> &
  Partial<Pick<RoleManifest, 'permissionFlagUniversalIdentifiers'>>;

const NARROW_REQUEST: RoleRequest = {
  recordsPermissions: {
    objects: [
      {
        objectUniversalIdentifier: STANDARD_OBJECTS.person.universalIdentifier,
        canReadAllRecords: true,
      },
    ],
  },
};

const WIDE_REQUEST: RoleRequest = {
  recordsPermissions: { canReadAllRecords: true, objects: [] },
};

const buildManifest = ({
  applicationUniversalIdentifier,
  requestedRoleUniversalIdentifier,
  request,
}: {
  applicationUniversalIdentifier: string;
  requestedRoleUniversalIdentifier: string;
  // null declares no role, so the application has no requested role
  request: RoleRequest | null;
}) =>
  buildBaseManifest({
    appId: applicationUniversalIdentifier,
    roleId: requestedRoleUniversalIdentifier,
    overrides: {
      roles:
        request === null
          ? []
          : [
              {
                universalIdentifier: requestedRoleUniversalIdentifier,
                label: `Grant approval by source role ${applicationUniversalIdentifier}`,
                canBeAssignedToUsers: false,
                canBeAssignedToApiKeys: false,
                ...request,
              },
            ],
    },
  });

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
  beforeAll(() => {
    jest.useRealTimers();
  });

  afterAll(() => {
    jest.useFakeTimers();
  });

  describe('a LOCAL application', () => {
    const applicationUniversalIdentifier = randomUUID();
    const requestedRoleUniversalIdentifier = randomUUID();

    const sync = (request: RoleRequest) =>
      syncApplication({
        manifest: buildManifest({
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

    const uploadAndInstall = async ({
      applicationUniversalIdentifier,
      requestedRoleUniversalIdentifier,
      version,
      request,
    }: {
      applicationUniversalIdentifier: string;
      requestedRoleUniversalIdentifier: string;
      version: string;
      request: RoleRequest | null;
    }) => {
      const tarball = await createAppTarball({
        'manifest.json': JSON.stringify(
          buildManifest({
            applicationUniversalIdentifier,
            requestedRoleUniversalIdentifier,
            request,
          }),
        ),
        'package.json': JSON.stringify({
          name: `test-application-grant-approval-${applicationUniversalIdentifier}`,
          version,
        }),
      });

      const { errors: uploadErrors } = await uploadAppTarball({
        tarballBuffer: tarball,
        universalIdentifier: applicationUniversalIdentifier,
      });

      expect(uploadErrors).toBeUndefined();

      const { errors: installErrors } = await installApplication({
        input: { universalIdentifier: applicationUniversalIdentifier, version },
        expectToFail: false,
      });

      expect(installErrors).toBeUndefined();

      return (await findApplicationIdByUniversalIdentifier({
        universalIdentifier: applicationUniversalIdentifier,
      }))!;
    };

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

      const applicationId = await uploadAndInstall({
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

      await uploadAndInstall({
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

      const applicationId = await uploadAndInstall({
        applicationUniversalIdentifier,
        requestedRoleUniversalIdentifier,
        version: '2.0.0',
        request: WIDE_REQUEST,
      });

      expect(
        await findApplicationPendingPermissions({ applicationId }),
      ).toMatchObject({ recordsPermissions: { canReadAllRecords: true } });
    });

    it('keeps a wide request pending after an upgrade that had no requested role', async () => {
      const applicationUniversalIdentifier = randomUUID();
      const requestedRoleUniversalIdentifier = randomUUID();

      applicationUniversalIdentifiers.push(applicationUniversalIdentifier);

      const applicationId = await uploadAndInstall({
        applicationUniversalIdentifier,
        requestedRoleUniversalIdentifier,
        version: '1.0.0',
        request: NARROW_REQUEST,
      });

      await uploadAndInstall({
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

      await uploadAndInstall({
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
        recordsPermissions: { canReadAllRecords: true },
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

      const applicationId = await uploadAndInstall({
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
        await uploadAndInstall({
          applicationUniversalIdentifier,
          requestedRoleUniversalIdentifier,
          version: '2.0.0',
          request: WIDE_REQUEST,
        });

        expect(
          await findApplicationPendingPermissions({ applicationId }),
        ).toMatchObject({
          recordsPermissions: {
            canReadAllRecords: false,
            objects: [
              {
                objectUniversalIdentifier:
                  STANDARD_OBJECTS.company.universalIdentifier,
                canReadAllRecords: true,
              },
            ],
          },
        });

        const { errors: refusedErrors } = await readCompany(true);

        expect(refusedErrors).toBeDefined();

        await approveApplicationPendingPermissions({ applicationId });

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
