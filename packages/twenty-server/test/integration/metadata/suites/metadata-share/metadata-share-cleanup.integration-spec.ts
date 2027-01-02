/* @license Enterprise */

import { randomUUID } from 'node:crypto';

import { currentUser } from 'test/integration/graphql/suites/user-session/utils/current-user.util';
import { deleteUserFromWorkspace } from 'test/integration/graphql/suites/user-session/utils/delete-user-from-workspace.util';
import { deleteCoreWorkflows } from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { createCoreWorkflowOwnedBy } from 'test/integration/graphql/suites/workflow/utils/create-core-workflow-owned-by.util';
import { signUpInWorkspaceAndGetAccessToken } from 'test/integration/graphql/utils/sign-up-in-workspace-and-get-access-token.util';
import { findWorkflowSharing } from 'test/integration/metadata/suites/metadata-share/utils/find-workflow-sharing.util';
import { shareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow.util';
import { createRoleWithPermissionFlags } from 'test/integration/metadata/suites/role/utils/create-role-with-permission-flags.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { ItemPermissionFlag } from 'twenty-shared/constants';
import { FeatureFlagKey, RecordSharePrincipalType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

type WorkflowShareRow = {
  workflowId: string;
  userWorkspaceId: string;
};

const findWorkflowShareRows = (): Promise<WorkflowShareRow[]> =>
  global.testDataSource.query(
    `SELECT DISTINCT "rolePermissionFlag"."workflowId", "roleTarget"."userWorkspaceId"
     FROM core."rolePermissionFlag"
     INNER JOIN core."roleTarget" ON "roleTarget"."roleId" = "rolePermissionFlag"."roleId"
     WHERE "rolePermissionFlag"."workspaceId" = $1
     AND "rolePermissionFlag"."workflowId" IS NOT NULL`,
    [SEED_APPLE_WORKSPACE_ID],
  );

const setMetadataSharingEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
    value,
    expectToFail: false,
  });

const createPrivateWorkflowOwnedBy = (userWorkspaceId: string) =>
  createCoreWorkflowOwnedBy({
    name: `Metadata share cleanup ${randomUUID()}`,
    isPrivate: true,
    userWorkspaceId,
  });

describe('Metadata share cleanup', () => {
  beforeAll(async () => {
    await setMetadataSharingEnabled(true);
  });

  afterAll(async () => {
    await setMetadataSharingEnabled(false);
  });

  it('removes the shares of a deleted workflow', async () => {
    const coreWorkflowId = await createPrivateWorkflowOwnedBy(
      USER_WORKSPACE_DATA_SEED_IDS.JANE,
    );

    await shareWorkflow({
      coreWorkflowId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    expect(await findWorkflowShareRows()).toContainEqual({
      workflowId: coreWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });

    expect(await findWorkflowShareRows()).not.toContainEqual(
      expect.objectContaining({ workflowId: coreWorkflowId }),
    );
  });

  it('removes the shares of a deleted role', async () => {
    const coreWorkflowId = await createPrivateWorkflowOwnedBy(
      USER_WORKSPACE_DATA_SEED_IDS.JANE,
    );
    const roleId = await createRoleWithPermissionFlags({
      permissionFlagKeys: [],
    });

    try {
      const shareResponse = await shareWorkflow({
        coreWorkflowId,
        roleId,
      });

      expect(shareResponse.body.data.setMetadataShare.shares).toEqual([
        {
          principalType: RecordSharePrincipalType.ROLE,
          principalId: roleId,
          accessLevel: MetadataShareAccessLevel.EDITOR,
        },
      ]);

      await deleteOneRole({
        input: { idToDelete: roleId },
        expectToFail: false,
      });

      const response = await findWorkflowSharing({ coreWorkflowId });

      expect(response.body.errors).toBeUndefined();
      expect(response.body.data.metadataSharing.shares).toEqual([]);
    } finally {
      await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
    }
  });

  describe('when a member is removed', () => {
    let leavingUserWorkspaceId: string;
    let janeWorkflowId: string;
    let leavingMemberWorkflowId: string;
    let sharingRoleId: string;

    beforeAll(async () => {
      const leavingMemberAccessToken = await signUpInWorkspaceAndGetAccessToken(
        `metadata-share-cleanup-${randomUUID()}@example.com`,
      );

      const { data } = await currentUser({
        token: leavingMemberAccessToken,
        gqlFields: 'workspaceMember { id } currentUserWorkspace { id }',
        expectToFail: false,
      });

      const leavingUserWorkspace = data.currentUser.currentUserWorkspace;

      if (!isDefined(leavingUserWorkspace)) {
        throw new Error('The signed-up member has no user workspace');
      }

      leavingUserWorkspaceId = leavingUserWorkspace.id;

      sharingRoleId = await createRoleWithPermissionFlags({
        permissionFlagKeys: [ItemPermissionFlag.WORKFLOW_SHARE],
      });
      await updateWorkspaceMemberRole({
        input: {
          workspaceMemberId: data.currentUser.workspaceMember.id,
          roleId: sharingRoleId,
        },
        expectToFail: false,
      });

      janeWorkflowId = await createPrivateWorkflowOwnedBy(
        USER_WORKSPACE_DATA_SEED_IDS.JANE,
      );
      leavingMemberWorkflowId = await createPrivateWorkflowOwnedBy(
        leavingUserWorkspaceId,
      );

      await shareWorkflow({
        coreWorkflowId: janeWorkflowId,
        workspaceMemberId: data.currentUser.workspaceMember.id,
      });
      await shareWorkflow({
        coreWorkflowId: leavingMemberWorkflowId,
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        token: leavingMemberAccessToken,
      });

      expect(await findWorkflowShareRows()).toEqual(
        expect.arrayContaining([
          {
            workflowId: janeWorkflowId,
            userWorkspaceId: leavingUserWorkspaceId,
          },
          {
            workflowId: leavingMemberWorkflowId,
            userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
          },
        ]),
      );

      await deleteUserFromWorkspace({
        input: {
          workspaceMemberIdToDelete: data.currentUser.workspaceMember.id,
        },
        expectToFail: false,
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });
    });

    afterAll(async () => {
      await deleteCoreWorkflows({
        coreWorkflowIds: [janeWorkflowId, leavingMemberWorkflowId],
      });
      await deleteOneRole({
        input: { idToDelete: sharingRoleId },
        expectToFail: false,
      });
    });

    it('removes the shares they received', async () => {
      expect(await findWorkflowShareRows()).not.toContainEqual(
        expect.objectContaining({
          userWorkspaceId: leavingUserWorkspaceId,
        }),
      );
    });

    it('does not leave the successor sharing an inherited workflow with themselves', async () => {
      const response = await findWorkflowSharing({
        coreWorkflowId: leavingMemberWorkflowId,
      });

      expect(response.body.errors).toBeUndefined();
      expect(response.body.data.metadataSharing.shares).toEqual([]);
    });
  });
});
