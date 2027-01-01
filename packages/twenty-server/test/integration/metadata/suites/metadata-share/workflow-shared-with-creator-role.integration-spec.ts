/* @license Enterprise */

import { randomUUID } from 'node:crypto';

import {
  createCoreWorkflow,
  deleteCoreWorkflows,
  updateCoreWorkflow,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { arrangeMemberWithPermissionFlags } from 'test/integration/graphql/utils/arrange-member-with-permission-flags.util';
import { shareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow.util';
import { upsertPermissionFlags } from 'test/integration/metadata/suites/role-permission-flag/utils/upsert-permission-flags.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { findUserWorkspaceRoleTargets } from 'test/integration/utils/find-user-workspace-role-targets.util';
import {
  ItemPermissionFlag,
  PermissionFlagType,
} from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const NOT_UPDATABLE_REFUSAL = "'workflow.update' is not permitted";
const TEAMMATE_TOKEN = APPLE_PHIL_GUEST_ACCESS_TOKEN;

const setMetadataSharingEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
    value,
    expectToFail: false,
  });

const setTeammateRole = (roleId: string) =>
  updateWorkspaceMemberRole({
    input: {
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL,
      roleId,
    },
    expectToFail: false,
  });

describe('Sharing a workflow with a role its creator holds', () => {
  let creatorToken: string;
  let sharedRoleId: string;
  let previousTeammateRoleId: string;
  let cleanupCreator: () => Promise<void>;
  let coreWorkflowId: string;

  const letRoleManageWorkflows = () =>
    upsertPermissionFlags({
      input: {
        roleId: sharedRoleId,
        permissionFlagKeys: [PermissionFlagType.WORKFLOWS],
      },
      expectToFail: false,
    });

  const letRoleOnlyReadAndShareWorkflows = () =>
    upsertPermissionFlags({
      input: {
        roleId: sharedRoleId,
        permissionFlagKeys: [
          ItemPermissionFlag.WORKFLOW_READ,
          ItemPermissionFlag.WORKFLOW_SHARE,
        ],
      },
      expectToFail: false,
    });

  const shareWithOwnRole = async () => {
    const { body } = await shareWorkflow({
      coreWorkflowId,
      roleId: sharedRoleId,
      token: creatorToken,
    });

    expect(body.errors).toBeUndefined();
  };

  const setIsPrivate = (isPrivate: boolean) =>
    updateCoreWorkflow({
      input: { coreWorkflowId, isPrivate },
      token: creatorToken,
    });

  const renameAs = (token: string) =>
    updateCoreWorkflow({
      input: { coreWorkflowId, name: `Renamed ${randomUUID()}` },
      token,
    });

  beforeAll(async () => {
    await setMetadataSharingEnabled(true);

    ({
      token: creatorToken,
      roleId: sharedRoleId,
      cleanup: cleanupCreator,
    } = await arrangeMemberWithPermissionFlags({
      permissionFlagKeys: [PermissionFlagType.WORKFLOWS],
    }));

    [{ roleId: previousTeammateRoleId }] = await findUserWorkspaceRoleTargets({
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.PHIL,
    });
    await setTeammateRole(sharedRoleId);
  });

  beforeEach(async () => {
    ({ coreWorkflowId } = await createCoreWorkflow({
      name: `Shared with own role ${randomUUID()}`,
      token: creatorToken,
    }));
  });

  afterEach(async () => {
    await letRoleManageWorkflows();
    await deleteCoreWorkflows({
      coreWorkflowIds: [coreWorkflowId],
      token: creatorToken,
    });
  });

  afterAll(async () => {
    await setTeammateRole(previousTeammateRoleId);
    await cleanupCreator();
    await setMetadataSharingEnabled(false);
  });

  it.each([
    {
      title: 'shared after the role lost the permission',
      arrange: async () => {
        await letRoleOnlyReadAndShareWorkflows();
        await shareWithOwnRole();
      },
    },
    {
      title: 'shared before the role lost the permission',
      arrange: async () => {
        await shareWithOwnRole();
        await letRoleOnlyReadAndShareWorkflows();
      },
    },
    {
      title: 'shared while private, then opened to the workspace',
      arrange: async () => {
        await setIsPrivate(true);
        await shareWithOwnRole();
        await setIsPrivate(false);
        await letRoleOnlyReadAndShareWorkflows();
      },
    },
  ])(
    'lets teammates, not the creator, edit a public workflow $title',
    async ({ arrange }) => {
      await arrange();

      await expect(renameAs(creatorToken)).rejects.toThrow(
        NOT_UPDATABLE_REFUSAL,
      );
      await expect(renameAs(TEAMMATE_TOKEN)).resolves.toBeDefined();
    },
  );

  it('lets the creator and teammates edit a private workflow', async () => {
    await setIsPrivate(true);
    await shareWithOwnRole();
    await letRoleOnlyReadAndShareWorkflows();

    await expect(renameAs(creatorToken)).resolves.toBeDefined();
    await expect(renameAs(TEAMMATE_TOKEN)).resolves.toBeDefined();
  });
});
