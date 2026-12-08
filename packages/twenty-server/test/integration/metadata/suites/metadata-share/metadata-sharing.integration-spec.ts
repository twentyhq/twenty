/* @license Enterprise */

import { randomUUID } from 'node:crypto';

import {
  createCoreWorkflow,
  deleteCoreWorkflows,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { updateCoreWorkflowIsPrivate } from 'test/integration/graphql/suites/workflow/utils/update-core-workflow-is-private.util';
import { findWorkflowSharing } from 'test/integration/metadata/suites/metadata-share/utils/find-workflow-sharing.util';
import { shareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow.util';
import { shareWorkflowWithMember } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow-with-member.util';
import { unshareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/unshare-workflow.util';
import { unshareWorkflowWithMember } from 'test/integration/metadata/suites/metadata-share/utils/unshare-workflow-with-member.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { createRoleWithPermissionFlags } from 'test/integration/metadata/suites/role/utils/create-role-with-permission-flags.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { FeatureFlagKey } from 'twenty-shared/types';

import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';

const JONY_SHARE = {
  sharedWithUserWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
  sharedWithRoleId: null,
};

const setMetadataSharingEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
    value,
    expectToFail: false,
  });

const createWorkflow = async ({ isPrivate }: { isPrivate: boolean }) => {
  const { coreWorkflowId } = await createCoreWorkflow({
    name: `Metadata sharing ${randomUUID()}`,
  });

  if (isPrivate) {
    await updateCoreWorkflowIsPrivate({
      input: { coreWorkflowId, isPrivate: true },
      expectToFail: false,
    });
  }

  return coreWorkflowId;
};

describe('Metadata sharing', () => {
  let privateWorkflowId: string;
  let sharedWorkflowId: string;
  let memberRoleId: string;
  let agentRoleId: string;

  beforeAll(async () => {
    await setMetadataSharingEnabled(true);
    privateWorkflowId = await createWorkflow({ isPrivate: true });
    sharedWorkflowId = await createWorkflow({ isPrivate: false });
    memberRoleId = await createRoleWithPermissionFlags({
      permissionFlagKeys: [],
    });

    const { data } = await createOneRole({
      input: {
        label: `Agent role ${randomUUID().slice(0, 8)}`,
        canBeAssignedToUsers: false,
        canBeAssignedToAgents: true,
        canBeAssignedToApiKeys: false,
      },
      gqlFields: 'id',
      expectToFail: false,
    });

    agentRoleId = data.createOneRole.id;
  });

  afterEach(async () => {
    await unshareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });
    await unshareWorkflow({
      coreWorkflowId: privateWorkflowId,
      sharedWithRoleId: memberRoleId,
    });
  });

  afterAll(async () => {
    await deleteCoreWorkflows({
      coreWorkflowIds: [privateWorkflowId, sharedWorkflowId],
    });
    await deleteOneRole({
      input: { idToDelete: memberRoleId },
      expectToFail: false,
    });
    await deleteOneRole({
      input: { idToDelete: agentRoleId },
      expectToFail: false,
    });
    await setMetadataSharingEnabled(false);
  });

  it('lets the creator share a private workflow with a member once', async () => {
    await shareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    const response = await shareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.setMetadataShare.shares).toEqual([JONY_SHARE]);

    const sharing = await findWorkflowSharing({
      coreWorkflowId: privateWorkflowId,
    });

    expect(sharing.body.errors).toBeUndefined();
    expect(sharing.body.data.metadataSharing.shares).toEqual([JONY_SHARE]);
  });

  it('lets the creator remove a share', async () => {
    await shareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    const response = await unshareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.removeMetadataShare.shares).toEqual([]);
  });

  it('lets the creator share a private workflow with a member and a role', async () => {
    const roleShare = {
      sharedWithUserWorkspaceId: null,
      sharedWithRoleId: memberRoleId,
    };

    await shareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    const shareResponse = await shareWorkflow({
      coreWorkflowId: privateWorkflowId,
      sharedWithRoleId: memberRoleId,
    });

    expect(shareResponse.body.errors).toBeUndefined();
    expect(shareResponse.body.data.setMetadataShare.shares).toEqual([
      JONY_SHARE,
      roleShare,
    ]);

    const unshareResponse = await unshareWorkflow({
      coreWorkflowId: privateWorkflowId,
      sharedWithRoleId: memberRoleId,
    });

    expect(unshareResponse.body.errors).toBeUndefined();
    expect(unshareResponse.body.data.removeMetadataShare.shares).toEqual([
      JONY_SHARE,
    ]);
  });

  it.each([
    {
      operation: 'list the shares of',
      request: () =>
        findWorkflowSharing({
          coreWorkflowId: privateWorkflowId,
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
        }),
    },
    {
      operation: 'share',
      request: () =>
        shareWorkflowWithMember({
          coreWorkflowId: privateWorkflowId,
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.PHIL,
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
        }),
    },
    {
      operation: 'unshare',
      request: () =>
        unshareWorkflowWithMember({
          coreWorkflowId: privateWorkflowId,
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
        }),
    },
  ])(
    'answers not found when a member who is not the creator tries to $operation the workflow',
    async ({ request }) => {
      await shareWorkflowWithMember({
        coreWorkflowId: privateWorkflowId,
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
      });

      const response = await request();

      expect(response.body.errors?.[0]?.extensions?.code).toBe('NOT_FOUND');
    },
  );

  it('answers not found for a workflow that does not exist', async () => {
    const response = await shareWorkflowWithMember({
      coreWorkflowId: randomUUID(),
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    expect(response.body.errors?.[0]?.extensions?.code).toBe('NOT_FOUND');
  });

  it('refuses to share a workflow that is not private', async () => {
    const response = await shareWorkflowWithMember({
      coreWorkflowId: sharedWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    expect(response.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });

  it.each([
    {
      sharedWithPrincipal: 'the creator',
      getSharedWithPrincipalArgs: () => ({
        sharedWithUserWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      }),
    },
    {
      sharedWithPrincipal: 'a member of another workspace',
      getSharedWithPrincipalArgs: () => ({
        sharedWithUserWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE_ACME,
      }),
    },
    {
      sharedWithPrincipal: 'a role that does not exist',
      getSharedWithPrincipalArgs: () => ({ sharedWithRoleId: randomUUID() }),
    },
    {
      sharedWithPrincipal: 'a role members cannot hold',
      getSharedWithPrincipalArgs: () => ({ sharedWithRoleId: agentRoleId }),
    },
    {
      sharedWithPrincipal: 'both a member and a role',
      getSharedWithPrincipalArgs: () => ({
        sharedWithUserWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
        sharedWithRoleId: memberRoleId,
      }),
    },
    {
      sharedWithPrincipal: 'nobody',
      getSharedWithPrincipalArgs: () => ({}),
    },
  ])(
    'refuses to share with $sharedWithPrincipal',
    async ({ getSharedWithPrincipalArgs }) => {
      const response = await shareWorkflow({
        coreWorkflowId: privateWorkflowId,
        ...getSharedWithPrincipalArgs(),
      });

      expect(response.body.errors?.[0]?.extensions?.code).toBe(
        'BAD_USER_INPUT',
      );
    },
  );

  it('refuses API keys', async () => {
    const response = await findWorkflowSharing({
      coreWorkflowId: privateWorkflowId,
      token: API_KEY_ACCESS_TOKEN,
    });

    expect(response.body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
  });

  it('is unavailable while the flag is off', async () => {
    await setMetadataSharingEnabled(false);

    try {
      const response = await findWorkflowSharing({
        coreWorkflowId: privateWorkflowId,
      });

      expect(response.body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
    } finally {
      await setMetadataSharingEnabled(true);
    }
  });
});
