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
import { upsertPermissionFlags } from 'test/integration/metadata/suites/role-permission-flag/utils/upsert-permission-flags.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { createRoleWithPermissionFlags } from 'test/integration/metadata/suites/role/utils/create-role-with-permission-flags.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey, RecordSharePrincipalType } from 'twenty-shared/types';

import { MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const JONY_SHARE = {
  principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
  principalId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
  accessLevel: MetadataShareAccessLevel.EDITOR,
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
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });
    await unshareWorkflow({
      coreWorkflowId: privateWorkflowId,
      roleId: memberRoleId,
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
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    const response = await shareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.setMetadataShare.shares).toEqual([JONY_SHARE]);

    const sharing = await findWorkflowSharing({
      coreWorkflowId: privateWorkflowId,
    });

    expect(sharing.body.errors).toBeUndefined();
    expect(sharing.body.data.metadataSharing.shares).toEqual([JONY_SHARE]);
  });

  it.each([
    {
      from: MetadataShareAccessLevel.VIEWER,
      to: MetadataShareAccessLevel.EDITOR,
    },
    {
      from: MetadataShareAccessLevel.EDITOR,
      to: MetadataShareAccessLevel.RUNNER,
    },
  ])(
    'lets the creator move a share from $from to $to',
    async ({ from, to }) => {
      const share = (accessLevel: MetadataShareAccessLevel) =>
        shareWorkflowWithMember({
          coreWorkflowId: privateWorkflowId,
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
          accessLevel,
        });

      await share(from);

      const response = await share(to);

      expect(response.body.errors).toBeUndefined();
      expect(response.body.data.setMetadataShare.shares).toEqual([
        { ...JONY_SHARE, accessLevel: to },
      ]);
    },
  );

  it('lets the creator remove a share', async () => {
    await shareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    const response = await unshareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.removeMetadataShare.shares).toEqual([]);
  });

  it('lets the creator share a private workflow with a member and a role', async () => {
    const roleShare = {
      principalType: RecordSharePrincipalType.ROLE,
      principalId: memberRoleId,
      accessLevel: MetadataShareAccessLevel.EDITOR,
    };

    await shareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    const shareResponse = await shareWorkflow({
      coreWorkflowId: privateWorkflowId,
      roleId: memberRoleId,
    });

    expect(shareResponse.body.errors).toBeUndefined();
    expect(shareResponse.body.data.setMetadataShare.shares).toEqual([
      JONY_SHARE,
      roleShare,
    ]);

    const unshareResponse = await unshareWorkflow({
      coreWorkflowId: privateWorkflowId,
      roleId: memberRoleId,
    });

    expect(unshareResponse.body.errors).toBeUndefined();
    expect(unshareResponse.body.data.removeMetadataShare.shares).toEqual([
      JONY_SHARE,
    ]);
  });

  it('keeps the share of a role whose permissions are saved', async () => {
    await shareWorkflow({
      coreWorkflowId: privateWorkflowId,
      roleId: memberRoleId,
    });
    await upsertPermissionFlags({
      input: {
        roleId: memberRoleId,
        permissionFlagKeys: [PermissionFlagType.VIEWS],
      },
      expectToFail: false,
    });

    const response = await findWorkflowSharing({
      coreWorkflowId: privateWorkflowId,
    });

    expect(response.body.data.metadataSharing.shares).toEqual([
      expect.objectContaining({ principalId: memberRoleId }),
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
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL,
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
        }),
    },
    {
      operation: 'unshare',
      request: () =>
        unshareWorkflowWithMember({
          coreWorkflowId: privateWorkflowId,
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
        }),
    },
  ])(
    'answers not found when a member who is not the creator tries to $operation the workflow',
    async ({ request }) => {
      await shareWorkflowWithMember({
        coreWorkflowId: privateWorkflowId,
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      });

      const response = await request();

      expect(response.body.errors?.[0]?.extensions?.code).toBe('NOT_FOUND');
    },
  );

  it('answers not found for a workflow that does not exist', async () => {
    const response = await shareWorkflowWithMember({
      coreWorkflowId: randomUUID(),
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    expect(response.body.errors?.[0]?.extensions?.code).toBe('NOT_FOUND');
  });

  it('refuses to share a workflow that is not private', async () => {
    const response = await shareWorkflowWithMember({
      coreWorkflowId: sharedWorkflowId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    expect(response.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });

  it.each([
    {
      sharedWith: 'the creator',
      getPrincipal: () => ({
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      }),
    },
    {
      sharedWith: 'someone who is not a member of the workspace',
      getPrincipal: () => ({
        workspaceMemberId: randomUUID(),
      }),
    },
    {
      sharedWith: 'a role that does not exist',
      getPrincipal: () => ({ roleId: randomUUID() }),
    },
    {
      sharedWith: 'a role members cannot hold',
      getPrincipal: () => ({ roleId: agentRoleId }),
    },
    {
      sharedWith: 'both a member and a role',
      getPrincipal: () => ({
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        roleId: memberRoleId,
      }),
    },
    {
      sharedWith: 'nobody',
      getPrincipal: () => ({}),
    },
  ])('refuses to share with $sharedWith', async ({ getPrincipal }) => {
    const response = await shareWorkflow({
      coreWorkflowId: privateWorkflowId,
      ...getPrincipal(),
    });

    expect(response.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });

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
