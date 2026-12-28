/* @license Enterprise */

import { randomUUID } from 'node:crypto';

import { currentUser } from 'test/integration/graphql/suites/user-session/utils/current-user.util';
import { deleteUserFromWorkspace } from 'test/integration/graphql/suites/user-session/utils/delete-user-from-workspace.util';
import { deleteCoreWorkflows } from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { createCoreWorkflowOwnedBy } from 'test/integration/graphql/suites/workflow/utils/create-core-workflow-owned-by.util';
import { signUpInWorkspaceAndGetAccessToken } from 'test/integration/graphql/utils/sign-up-in-workspace-and-get-access-token.util';
import { findWorkflowSharing } from 'test/integration/metadata/suites/metadata-share/utils/find-workflow-sharing.util';
import { shareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow.util';
import { shareWorkflowWithMember } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow-with-member.util';
import { createRoleWithPermissionFlags } from 'test/integration/metadata/suites/role/utils/create-role-with-permission-flags.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import {
  FeatureFlagKey,
  RecordShareAccessLevel,
  RecordSharePrincipalType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

type MetadataShareRow = {
  metadataId: string;
  sharedWithUserWorkspaceId: string;
};

const findMetadataShareRows = (): Promise<MetadataShareRow[]> =>
  global.testDataSource.query(
    `SELECT "metadataId", "sharedWithUserWorkspaceId" FROM core."metadataShare" WHERE "workspaceId" = $1`,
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

    await shareWorkflowWithMember({
      coreWorkflowId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    expect(await findMetadataShareRows()).toContainEqual({
      metadataId: coreWorkflowId,
      sharedWithUserWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });

    expect(await findMetadataShareRows()).not.toContainEqual(
      expect.objectContaining({ metadataId: coreWorkflowId }),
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
          accessLevel: RecordShareAccessLevel.READ_WRITE,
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

      janeWorkflowId = await createPrivateWorkflowOwnedBy(
        USER_WORKSPACE_DATA_SEED_IDS.JANE,
      );
      leavingMemberWorkflowId = await createPrivateWorkflowOwnedBy(
        leavingUserWorkspaceId,
      );

      await shareWorkflowWithMember({
        coreWorkflowId: janeWorkflowId,
        workspaceMemberId: data.currentUser.workspaceMember.id,
      });
      await shareWorkflowWithMember({
        coreWorkflowId: leavingMemberWorkflowId,
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        token: leavingMemberAccessToken,
      });

      expect(await findMetadataShareRows()).toEqual(
        expect.arrayContaining([
          {
            metadataId: janeWorkflowId,
            sharedWithUserWorkspaceId: leavingUserWorkspaceId,
          },
          {
            metadataId: leavingMemberWorkflowId,
            sharedWithUserWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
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
    });

    it('removes the shares they received', async () => {
      expect(await findMetadataShareRows()).not.toContainEqual(
        expect.objectContaining({
          sharedWithUserWorkspaceId: leavingUserWorkspaceId,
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
