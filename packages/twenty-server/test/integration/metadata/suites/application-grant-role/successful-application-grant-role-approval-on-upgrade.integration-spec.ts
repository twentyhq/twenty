import { randomUUID } from 'node:crypto';

import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperation } from 'test/integration/graphql/utils/destroy-one-operation.util';
import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { findOneOperation } from 'test/integration/graphql/utils/find-one-operation.util';
import { findAgents } from 'test/integration/metadata/suites/agent/utils/find-agents.util';
import { approveApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/approve-application-pending-permissions.util';
import { executeDatabaseToolThroughMcp } from 'test/integration/metadata/suites/application-grant-role/utils/execute-database-tool-through-mcp.util';
import {
  findApplicationDefaultRoleId,
  findApplicationGrantRole,
  findApplicationIdByUniversalIdentifier,
  findRolePermissionSnapshot,
} from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { findApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-pending-permissions.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { uploadAppTarball } from 'test/integration/metadata/suites/application/utils/upload-app-tarball.util';
import { generateApplicationAccessToken } from 'test/integration/utils/generate-application-access-token.util';
import { setApplicationGrantApprovalEnabled } from 'test/integration/metadata/suites/application-grant-role/utils/set-application-grant-approval-enabled.util';
import {
  type ObjectRecordsPermissionsManifest,
  type RoleManifest,
  type Manifest,
} from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationRecordsPermission } from 'src/engine/core-modules/application/application-grant-role/enums/application-records-permission.enum';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

jest.setTimeout(240000);

const APPLICATION_UNIVERSAL_IDENTIFIER = randomUUID();
const REQUESTED_ROLE_UNIVERSAL_IDENTIFIER = randomUUID();
const AGENT_ROLE_UNIVERSAL_IDENTIFIER = randomUUID();
const AGENT_UNIVERSAL_IDENTIFIER = randomUUID();
const AGENT_NAME = 'grant-approval-agent';
const INVOICE_OBJECT_UNIVERSAL_IDENTIFIER = randomUUID();
const INVOICE_OBJECT_NAME_SINGULAR = 'grantApprovalInvoice';
const COMPANY_NAME = `Grant approval company ${randomUUID()}`;

const COMPANY_READ: ObjectRecordsPermissionsManifest = {
  objectUniversalIdentifier: STANDARD_OBJECTS.company.universalIdentifier,
  canReadAllRecords: true,
};
const PERSON_READ: ObjectRecordsPermissionsManifest = {
  objectUniversalIdentifier: STANDARD_OBJECTS.person.universalIdentifier,
  canReadAllRecords: true,
};
const INVOICE_WRITE: ObjectRecordsPermissionsManifest = {
  objectUniversalIdentifier: INVOICE_OBJECT_UNIVERSAL_IDENTIFIER,
  canReadAllRecords: true,
  canUpdateAllRecords: true,
};

const buildRequestedRole = ({
  objects = [],
  permissionFlagUniversalIdentifiers = [],
}: {
  objects?: ObjectRecordsPermissionsManifest[];
  permissionFlagUniversalIdentifiers?: string[];
} = {}): RoleManifest => ({
  universalIdentifier: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
  label: 'Grant approval requested role',
  canBeAssignedToUsers: false,
  canBeAssignedToApiKeys: false,
  recordsPermissions: { objects },
  permissionFlagUniversalIdentifiers,
});

const uploadAndInstallVersion = async ({
  version,
  requestedRole,
  objects = [],
}: {
  version: string;
  requestedRole: RoleManifest;
  objects?: Manifest['objects'];
}) => {
  const tarball = await createAppTarball({
    'manifest.json': JSON.stringify(
      buildBaseManifest({
        appId: APPLICATION_UNIVERSAL_IDENTIFIER,
        roleId: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
        overrides: {
          roles: [
            requestedRole,
            {
              universalIdentifier: AGENT_ROLE_UNIVERSAL_IDENTIFIER,
              label: 'Grant approval agent role',
              canBeAssignedToUsers: false,
              canBeAssignedToApiKeys: false,
              canBeAssignedToAgents: true,
              recordsPermissions: { canReadAllRecords: true },
            },
          ],
          agents: [
            {
              universalIdentifier: AGENT_UNIVERSAL_IDENTIFIER,
              name: AGENT_NAME,
              label: 'Grant approval agent',
              prompt: 'You read records.',
              roleUniversalIdentifier: AGENT_ROLE_UNIVERSAL_IDENTIFIER,
            },
          ],
          objects,
        },
      }),
    ),
    'package.json': JSON.stringify({
      name: `test-application-grant-approval-${APPLICATION_UNIVERSAL_IDENTIFIER}`,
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

const INVOICE_OBJECT = {
  ...buildDefaultObjectManifest({
    nameSingular: INVOICE_OBJECT_NAME_SINGULAR,
    namePlural: 'grantApprovalInvoices',
    labelSingular: 'Grant approval invoice',
    labelPlural: 'Grant approval invoices',
    universalIdentifier: INVOICE_OBJECT_UNIVERSAL_IDENTIFIER,
    applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  }),
};

describe('Application grant approval on upgrade', () => {
  beforeAll(async () => {
    await setApplicationGrantApprovalEnabled(true);
  });

  afterAll(async () => {
    await setApplicationGrantApprovalEnabled(false);
  });

  let applicationId: string;
  let applicationToken: string;
  let agentToken: string;
  let companyId: string;

  const findGrantSnapshot = async () => {
    const grant = await findApplicationGrantRole({
      applicationId,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    });

    return findRolePermissionSnapshot(grant!.role.id);
  };

  const findRequestedRoleSnapshot = async () =>
    findRolePermissionSnapshot(
      await findApplicationDefaultRoleId({ applicationId }),
    );

  const readCompany = (token: string, expectToFail: boolean) =>
    findOneOperation({
      objectMetadataSingularName: 'company',
      gqlFields: 'id',
      filter: { id: { eq: companyId } },
      token,
      expectToFail,
    });

  beforeAll(async () => {
    jest.useRealTimers();

    await uploadAndInstallVersion({
      version: '1.0.0',
      requestedRole: buildRequestedRole({ objects: [PERSON_READ] }),
    });

    applicationId = (await findApplicationIdByUniversalIdentifier({
      universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    }))!;

    applicationToken = await generateApplicationAccessToken({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId,
    });

    const { data: agentsData } = await findAgents({
      gqlFields: 'id name applicationId',
      expectToFail: false,
      input: undefined,
    });

    const agentId = agentsData.findManyAgents.find(
      (agent) =>
        agent.applicationId === applicationId && agent.name === AGENT_NAME,
    )?.id;

    if (!isDefined(agentId)) {
      throw new Error('The application agent was not installed');
    }

    agentToken = await generateApplicationAccessToken({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId,
      agentId,
    });

    const { data } = await createOneOperation({
      objectMetadataSingularName: 'company',
      input: { name: COMPANY_NAME },
      expectToFail: false,
    });

    companyId = data.createOneResponse.id;
  });

  afterAll(async () => {
    await destroyOneOperation({
      objectMetadataSingularName: 'company',
      recordId: companyId,
    });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });

    jest.useFakeTimers();
  });

  it('copies the request into the grant on install', async () => {
    expect(await findGrantSnapshot()).toEqual(
      await findRequestedRoleSnapshot(),
    );
    expect(await findApplicationPendingPermissions({ applicationId })).toBe(
      null,
    );
  });

  it('leaves nothing pending when an upgrade asks for the same', async () => {
    const grantSnapshotBefore = await findGrantSnapshot();

    await uploadAndInstallVersion({
      version: '1.0.1',
      requestedRole: buildRequestedRole({ objects: [PERSON_READ] }),
    });

    expect(await findApplicationPendingPermissions({ applicationId })).toBe(
      null,
    );
    expect(await findGrantSnapshot()).toEqual(grantSnapshotBefore);
  });

  it('narrows the grant right away when an upgrade asks for less', async () => {
    await uploadAndInstallVersion({
      version: '1.1.0',
      requestedRole: buildRequestedRole(),
    });

    expect(await findApplicationPendingPermissions({ applicationId })).toBe(
      null,
    );
    expect((await findGrantSnapshot()).objectPermissions).toEqual([]);
  });

  it('keeps wider access to a standard object pending, refused to the application and its agent until approved', async () => {
    await uploadAndInstallVersion({
      version: '2.0.0',
      requestedRole: buildRequestedRole({ objects: [COMPANY_READ] }),
    });

    const pendingPermissions = await findApplicationPendingPermissions({
      applicationId,
    });

    expect(pendingPermissions).toMatchObject({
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
      permissionFlagUniversalIdentifiers: [],
    });

    const { errors } = await readCompany(applicationToken, true);

    expectOneNotInternalServerErrorSnapshot({ errors });

    const { payload: refusedAgentPayload } =
      await executeDatabaseToolThroughMcp({
        toolName: 'find_one_company',
        toolArguments: { id: companyId },
        token: agentToken,
      });

    expect(refusedAgentPayload).toMatchObject({ success: false });

    await approveApplicationPendingPermissions({
      applicationId,
      applicationVersion: '2.0.0',
    });

    expect(await findApplicationPendingPermissions({ applicationId })).toBe(
      null,
    );
    expect(await findGrantSnapshot()).toEqual(
      await findRequestedRoleSnapshot(),
    );

    const { data, errors: readErrors } = await readCompany(
      applicationToken,
      false,
    );

    expect(readErrors).toBeUndefined();
    expect(data.findResponse).toEqual({ id: companyId });

    const { payload: allowedAgentPayload } =
      await executeDatabaseToolThroughMcp({
        toolName: 'find_one_company',
        toolArguments: { id: companyId },
        token: agentToken,
      });

    expect(allowedAgentPayload).toMatchObject({ success: true });
  });

  it('applies access to a new object of its own without approval', async () => {
    await uploadAndInstallVersion({
      version: '3.0.0',
      requestedRole: buildRequestedRole({
        objects: [COMPANY_READ, INVOICE_WRITE],
      }),
      objects: [INVOICE_OBJECT],
    });

    expect(await findApplicationPendingPermissions({ applicationId })).toBe(
      null,
    );

    const { data, errors } = await createOneOperation({
      objectMetadataSingularName: INVOICE_OBJECT_NAME_SINGULAR,
      input: {},
      token: applicationToken,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
    expect(data.createOneResponse.id).toBeDefined();
  });

  describe('a new permission flag', () => {
    beforeAll(async () => {
      await uploadAndInstallVersion({
        version: '4.0.0',
        requestedRole: buildRequestedRole({
          objects: [COMPANY_READ, INVOICE_WRITE],
          permissionFlagUniversalIdentifiers: [SystemPermissionFlag.VIEWS],
        }),
        objects: [INVOICE_OBJECT],
      });
    });

    it('is pending', async () => {
      expect(
        await findApplicationPendingPermissions({ applicationId }),
      ).toMatchObject({
        recordsPermissions: { objects: [] },
        permissionFlagUniversalIdentifiers: [SystemPermissionFlag.VIEWS],
      });
    });

    it('is approved by an admin', async () => {
      await approveApplicationPendingPermissions({
        applicationId,
        applicationVersion: '4.0.0',
      });

      expect(await findApplicationPendingPermissions({ applicationId })).toBe(
        null,
      );
      expect((await findGrantSnapshot()).permissionFlags).toHaveLength(1);
    });
  });
});
