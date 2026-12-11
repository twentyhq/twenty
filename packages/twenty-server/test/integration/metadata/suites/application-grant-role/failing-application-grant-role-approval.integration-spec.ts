import { randomUUID } from 'node:crypto';

import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { approveApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/approve-application-pending-permissions.util';
import { findApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-pending-permissions.util';
import { installGrantApprovalApplicationVersion } from 'test/integration/metadata/suites/application-grant-role/utils/install-grant-approval-application-version.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { createRoleWithPermissionFlags } from 'test/integration/metadata/suites/role/utils/create-role-with-permission-flags.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { generateApplicationAccessToken } from 'test/integration/utils/generate-application-access-token.util';
import { setApplicationGrantApprovalEnabled } from 'test/integration/metadata/suites/application-grant-role/utils/set-application-grant-approval-enabled.util';
import {
  PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

import { type BaseGraphQLError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

jest.setTimeout(240000);

const PENDING_APPLICATION_UNIVERSAL_IDENTIFIER = randomUUID();
const SETTLED_APPLICATION_UNIVERSAL_IDENTIFIER = randomUUID();
const INSTALLED_VERSION = '2.0.0';

type TestSetup = {
  pendingApplicationId: string;
  settledApplicationId: string;
  pendingApplicationToken: string;
};

type TestContext = {
  attempt: (setup: TestSetup) => Promise<{ errors: BaseGraphQLError[] }>;
};

const flagOnlyRoleIds: string[] = [];

const approveAsJonyWithFlags = async (
  { pendingApplicationId }: TestSetup,
  permissionFlagKeys: PermissionFlagType[],
) => {
  const roleId = await createRoleWithPermissionFlags({ permissionFlagKeys });

  flagOnlyRoleIds.push(roleId);

  await updateWorkspaceMemberRole({
    input: { workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY, roleId },
    expectToFail: false,
  });

  return approveApplicationPendingPermissions({
    applicationId: pendingApplicationId,
    applicationVersion: INSTALLED_VERSION,
    token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    expectToFail: true,
  });
};

const testCases: EachTestingContext<TestContext>[] = [
  {
    title: 'a member who can only manage applications',
    context: {
      attempt: (setup) =>
        approveAsJonyWithFlags(setup, [PermissionFlagType.APPLICATIONS]),
    },
  },
  {
    title: 'a member who can only manage roles',
    context: {
      attempt: (setup) =>
        approveAsJonyWithFlags(setup, [PermissionFlagType.ROLES]),
    },
  },
  {
    title: 'the application itself',
    context: {
      attempt: ({ pendingApplicationId, pendingApplicationToken }) =>
        approveApplicationPendingPermissions({
          applicationId: pendingApplicationId,
          applicationVersion: INSTALLED_VERSION,
          token: pendingApplicationToken,
          expectToFail: true,
        }),
    },
  },
  {
    title: 'an API key',
    context: {
      attempt: ({ pendingApplicationId }) =>
        approveApplicationPendingPermissions({
          applicationId: pendingApplicationId,
          applicationVersion: INSTALLED_VERSION,
          token: API_KEY_ACCESS_TOKEN,
          expectToFail: true,
        }),
    },
  },
  {
    title: 'a version other than the installed one',
    context: {
      attempt: ({ pendingApplicationId }) =>
        approveApplicationPendingPermissions({
          applicationId: pendingApplicationId,
          applicationVersion: '1.0.0',
          expectToFail: true,
        }),
    },
  },
  {
    title: 'an application with nothing pending',
    context: {
      attempt: ({ settledApplicationId }) =>
        approveApplicationPendingPermissions({
          applicationId: settledApplicationId,
          applicationVersion: INSTALLED_VERSION,
          expectToFail: true,
        }),
    },
  },
  {
    title: 'an approval while the approval feature flag is off',
    context: {
      attempt: async ({ pendingApplicationId }) => {
        await setApplicationGrantApprovalEnabled(false);

        try {
          return await approveApplicationPendingPermissions({
            applicationId: pendingApplicationId,
            applicationVersion: INSTALLED_VERSION,
            expectToFail: true,
          });
        } finally {
          await setApplicationGrantApprovalEnabled(true);
        }
      },
    },
  },
  {
    title: 'an unknown application',
    context: {
      attempt: () =>
        approveApplicationPendingPermissions({
          applicationId: randomUUID(),
          applicationVersion: INSTALLED_VERSION,
          expectToFail: true,
        }),
    },
  },
];

const normalizeApplicationId = (message: string) =>
  message.replace(
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g,
    '<applicationId>',
  );

describe('Approving application pending permissions should fail', () => {
  beforeAll(async () => {
    await setApplicationGrantApprovalEnabled(true);
  });

  afterAll(async () => {
    await setApplicationGrantApprovalEnabled(false);
  });

  let setup: TestSetup;
  let memberRoleId: string;

  beforeAll(async () => {
    jest.useRealTimers();

    memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;

    const pendingApplicationInput = {
      applicationUniversalIdentifier: PENDING_APPLICATION_UNIVERSAL_IDENTIFIER,
      requestedRoleUniversalIdentifier: randomUUID(),
    };

    await installGrantApprovalApplicationVersion({
      ...pendingApplicationInput,
      version: '1.0.0',
      request: { recordsPermissions: { objects: [] } },
    });

    const pendingApplicationId = await installGrantApprovalApplicationVersion({
      ...pendingApplicationInput,
      version: INSTALLED_VERSION,
      request: {
        recordsPermissions: { objects: [] },
        permissionFlagUniversalIdentifiers: [SystemPermissionFlag.VIEWS],
      },
    });

    const settledApplicationId = await installGrantApprovalApplicationVersion({
      applicationUniversalIdentifier: SETTLED_APPLICATION_UNIVERSAL_IDENTIFIER,
      requestedRoleUniversalIdentifier: randomUUID(),
      version: INSTALLED_VERSION,
      request: {
        recordsPermissions: { objects: [] },
        permissionFlagUniversalIdentifiers: [SystemPermissionFlag.VIEWS],
      },
    });

    setup = {
      pendingApplicationId,
      settledApplicationId,
      pendingApplicationToken: await generateApplicationAccessToken({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId: pendingApplicationId,
      }),
    };
  });

  afterAll(async () => {
    await updateWorkspaceMemberRole({
      input: {
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        roleId: memberRoleId,
      },
      expectToFail: false,
    });

    for (const roleId of flagOnlyRoleIds) {
      await deleteOneRole({ input: { idToDelete: roleId } });
    }

    for (const applicationUniversalIdentifier of [
      PENDING_APPLICATION_UNIVERSAL_IDENTIFIER,
      SETTLED_APPLICATION_UNIVERSAL_IDENTIFIER,
    ]) {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier,
      });
    }

    jest.useFakeTimers();
  });

  it.each(eachTestingContextFilter(testCases))(
    'should refuse $title',
    async ({ context }) => {
      const pendingPermissionsBefore = await findApplicationPendingPermissions({
        applicationId: setup.pendingApplicationId,
      });

      expect(pendingPermissionsBefore).not.toBe(null);

      const { errors } = await context.attempt(setup);

      expectOneNotInternalServerErrorSnapshot({
        errors,
        normalizeMessage: normalizeApplicationId,
      });

      expect(
        await findApplicationPendingPermissions({
          applicationId: setup.pendingApplicationId,
        }),
      ).toEqual(pendingPermissionsBefore);
    },
  );
});
