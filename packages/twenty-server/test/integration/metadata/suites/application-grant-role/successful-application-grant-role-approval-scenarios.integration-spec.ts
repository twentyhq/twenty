import { randomUUID } from 'node:crypto';

import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperation } from 'test/integration/graphql/utils/destroy-one-operation.util';
import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { findOneOperation } from 'test/integration/graphql/utils/find-one-operation.util';
import { approveApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/approve-application-pending-permissions.util';
import {
  findApplicationDefaultRoleId,
  findApplicationGrantRole,
  findRolePermissionSnapshot,
} from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { findApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-pending-permissions.util';
import { type GrantApprovalRoleRequest } from 'test/integration/metadata/suites/application-grant-role/utils/grant-approval-role-request.type';
import { installGrantApprovalApplicationVersion } from 'test/integration/metadata/suites/application-grant-role/utils/install-grant-approval-application-version.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { generateApplicationAccessToken } from 'test/integration/utils/generate-application-access-token.util';
import { setApplicationGrantApprovalEnabled } from 'test/integration/metadata/suites/application-grant-role/utils/set-application-grant-approval-enabled.util';
import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { ApplicationSettingsPermission } from 'src/engine/core-modules/application/application-grant-role/enums/application-settings-permission.enum';
import { ApplicationRecordsPermission } from 'src/engine/core-modules/application/application-grant-role/enums/application-records-permission.enum';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

jest.setTimeout(240000);

const readObject = (
  objectUniversalIdentifier: string,
): ObjectRecordsPermissionsManifest => ({
  objectUniversalIdentifier,
  canReadAllRecords: true,
});

const COMPANY_READ = readObject(STANDARD_OBJECTS.company.universalIdentifier);
const PERSON_READ = readObject(STANDARD_OBJECTS.person.universalIdentifier);
const OPPORTUNITY_READ = readObject(
  STANDARD_OBJECTS.opportunity.universalIdentifier,
);

const requestReading = (
  objects: ObjectRecordsPermissionsManifest[],
  rest: Omit<GrantApprovalRoleRequest, 'recordsPermissions'> = {},
): GrantApprovalRoleRequest => ({ recordsPermissions: { objects }, ...rest });

describe('Application grant approval scenarios', () => {
  beforeAll(async () => {
    await setApplicationGrantApprovalEnabled(true);
  });

  afterAll(async () => {
    await setApplicationGrantApprovalEnabled(false);
  });

  const applicationUniversalIdentifiers: string[] = [];

  const createApplication = () => {
    const applicationUniversalIdentifier = randomUUID();

    applicationUniversalIdentifiers.push(applicationUniversalIdentifier);

    const requestedRoleUniversalIdentifier = randomUUID();

    const installVersion = (
      version: string,
      request: GrantApprovalRoleRequest,
      objects?: Parameters<
        typeof installGrantApprovalApplicationVersion
      >[0]['objects'],
    ) =>
      installGrantApprovalApplicationVersion({
        applicationUniversalIdentifier,
        requestedRoleUniversalIdentifier,
        version,
        request,
        objects,
      });

    return { applicationUniversalIdentifier, installVersion };
  };

  const findGrantSnapshot = async (applicationId: string) => {
    const grant = await findApplicationGrantRole({
      applicationId,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    });

    return findRolePermissionSnapshot(grant!.role.id);
  };

  const expectGrantToMatchRequest = async (applicationId: string) =>
    expect(await findGrantSnapshot(applicationId)).toEqual(
      await findRolePermissionSnapshot(
        await findApplicationDefaultRoleId({ applicationId }),
      ),
    );

  beforeAll(() => {
    jest.useRealTimers();
  });

  afterAll(async () => {
    for (const applicationUniversalIdentifier of applicationUniversalIdentifiers) {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier,
      });
    }

    jest.useFakeTimers();
  });

  describe('a permission flag removed then added back', () => {
    const { installVersion } = createApplication();
    let applicationId: string;

    beforeAll(async () => {
      applicationId = await installVersion(
        '1.0.0',
        requestReading([], {
          permissionFlagUniversalIdentifiers: [SystemPermissionFlag.VIEWS],
        }),
      );
    });

    it('is removed from the grant right away', async () => {
      expect(
        (await findGrantSnapshot(applicationId)).permissionFlags,
      ).toHaveLength(1);

      await installVersion('2.0.0', requestReading([]));

      expect(await findApplicationPendingPermissions({ applicationId })).toBe(
        null,
      );
      expect((await findGrantSnapshot(applicationId)).permissionFlags).toEqual(
        [],
      );
    });

    it('is pending again once a later version asks for it', async () => {
      await installVersion(
        '3.0.0',
        requestReading([], {
          permissionFlagUniversalIdentifiers: [SystemPermissionFlag.VIEWS],
        }),
      );

      expect(
        await findApplicationPendingPermissions({ applicationId }),
      ).toMatchObject({
        permissionFlagUniversalIdentifiers: [SystemPermissionFlag.VIEWS],
      });
      expect((await findGrantSnapshot(applicationId)).permissionFlags).toEqual(
        [],
      );
    });
  });

  it('applies access to a new object of its own and holds the rest of the same upgrade', async () => {
    const { applicationUniversalIdentifier, installVersion } =
      createApplication();
    const invoiceObjectUniversalIdentifier = randomUUID();
    const invoiceObjectNameSingular = 'grantScenarioInvoice';

    const applicationId = await installVersion(
      '1.0.0',
      requestReading([PERSON_READ]),
    );

    await installVersion(
      '2.0.0',
      requestReading(
        [
          PERSON_READ,
          COMPANY_READ,
          {
            objectUniversalIdentifier: invoiceObjectUniversalIdentifier,
            canReadAllRecords: true,
            canUpdateAllRecords: true,
          },
        ],
        { permissionFlagUniversalIdentifiers: [SystemPermissionFlag.VIEWS] },
      ),
      [
        buildDefaultObjectManifest({
          nameSingular: invoiceObjectNameSingular,
          namePlural: 'grantScenarioInvoices',
          labelSingular: 'Grant scenario invoice',
          labelPlural: 'Grant scenario invoices',
          universalIdentifier: invoiceObjectUniversalIdentifier,
          applicationUniversalIdentifier,
        }),
      ],
    );

    expect(
      await findApplicationPendingPermissions({ applicationId }),
    ).toMatchObject({
      recordsPermissions: {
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
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.VIEWS],
    });

    const applicationToken = await generateApplicationAccessToken({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId,
    });

    const { data: invoiceData, errors: invoiceErrors } =
      await createOneOperation({
        objectMetadataSingularName: invoiceObjectNameSingular,
        input: {},
        token: applicationToken,
        expectToFail: false,
      });

    expect(invoiceErrors).toBeUndefined();
    expect(invoiceData.createOneResponse.id).toBeDefined();

    const { data: companyData } = await createOneOperation({
      objectMetadataSingularName: 'company',
      input: { name: `Grant scenario company ${randomUUID()}` },
      expectToFail: false,
    });
    const companyId = companyData.createOneResponse.id;

    try {
      const { errors: companyErrors } = await findOneOperation({
        objectMetadataSingularName: 'company',
        gqlFields: 'id',
        filter: { id: { eq: companyId } },
        token: applicationToken,
        expectToFail: true,
      });

      expectOneNotInternalServerErrorSnapshot({ errors: companyErrors });
    } finally {
      await destroyOneOperation({
        objectMetadataSingularName: 'company',
        recordId: companyId,
      });
    }
  });

  it('holds a settings switch until approved', async () => {
    const { installVersion } = createApplication();

    const applicationId = await installVersion(
      '1.0.0',
      requestReading([PERSON_READ]),
    );

    await installVersion(
      '2.0.0',
      requestReading([PERSON_READ], { canAccessAllTools: true }),
    );

    expect(
      await findApplicationPendingPermissions({ applicationId }),
    ).toMatchObject({
      settings: [ApplicationSettingsPermission.CAN_ACCESS_ALL_TOOLS],
    });
    expect(
      (await findGrantSnapshot(applicationId)).switches.canAccessAllTools,
    ).toBe(false);

    await approveApplicationPendingPermissions({
      applicationId,
      applicationVersion: '2.0.0',
    });

    expect(await findApplicationPendingPermissions({ applicationId })).toBe(
      null,
    );
    expect(
      (await findGrantSnapshot(applicationId)).switches.canAccessAllTools,
    ).toBe(true);
  });

  it('shows what the latest of several pending upgrades asks for, and approves it', async () => {
    const { installVersion } = createApplication();

    const applicationId = await installVersion('1.0.0', requestReading([]));

    await installVersion(
      '2.0.0',
      requestReading([COMPANY_READ, OPPORTUNITY_READ]),
    );
    await installVersion('3.0.0', requestReading([COMPANY_READ, PERSON_READ]));

    const pendingPermissions = await findApplicationPendingPermissions({
      applicationId,
    });

    expect(
      pendingPermissions?.recordsPermissions.objects
        .map(({ objectUniversalIdentifier }) => objectUniversalIdentifier)
        .sort(),
    ).toEqual(
      [
        STANDARD_OBJECTS.company.universalIdentifier,
        STANDARD_OBJECTS.person.universalIdentifier,
      ].sort(),
    );

    await approveApplicationPendingPermissions({
      applicationId,
      applicationVersion: '3.0.0',
    });

    expect(await findApplicationPendingPermissions({ applicationId })).toBe(
      null,
    );
    await expectGrantToMatchRequest(applicationId);
  });
});
