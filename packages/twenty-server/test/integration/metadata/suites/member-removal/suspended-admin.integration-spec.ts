import { randomUUID } from 'node:crypto';

import { currentUser } from 'test/integration/graphql/suites/user-session/utils/current-user.util';
import { deleteUserFromWorkspace } from 'test/integration/graphql/suites/user-session/utils/delete-user-from-workspace.util';
import { arrangeMemberWithPermissionFlags } from 'test/integration/graphql/utils/arrange-member-with-permission-flags.util';
import { setUserWorkspaceSuspendedAt } from 'test/integration/graphql/utils/set-user-workspace-suspended-at.util';
import { signUpInWorkspaceAndGetAccessToken } from 'test/integration/graphql/utils/sign-up-in-workspace-and-get-access-token.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { createOneViewOnObject } from 'test/integration/metadata/suites/view/utils/create-one-view-on-object.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { findViewOwnership } from 'test/integration/metadata/suites/view/utils/find-view-ownership.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { PermissionsExceptionMessage } from 'src/engine/permissions/permissions.exception';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const { JANE, PHIL } = USER_WORKSPACE_DATA_SEED_IDS;

const suspend = (userWorkspaceId: string) =>
  setUserWorkspaceSuspendedAt({ userWorkspaceId, suspendedAt: new Date() });

const reactivate = (userWorkspaceId: string) =>
  setUserWorkspaceSuspendedAt({ userWorkspaceId, suspendedAt: null });

const assignRoleToPhil = ({
  roleId,
  expectToFail = false,
  token,
}: {
  roleId: string;
  expectToFail?: boolean;
  token?: string;
}) =>
  updateWorkspaceMemberRole({
    input: { workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL, roleId },
    gqlFields: 'id roles { id }',
    expectToFail,
    token,
  });

const signUpMember = async () => {
  const token = await signUpInWorkspaceAndGetAccessToken(
    `suspended-admin-${randomUUID()}@example.com`,
  );
  const { data } = await currentUser({
    token,
    gqlFields: 'currentUserWorkspace { id } workspaceMember { id }',
    expectToFail: false,
  });

  jestExpectToBeDefined(data.currentUser.currentUserWorkspace);

  return {
    token,
    userWorkspaceId: data.currentUser.currentUserWorkspace.id,
    workspaceMemberId: data.currentUser.workspaceMember.id,
  };
};

describe('Suspended admins', () => {
  let adminRoleId: string;
  let guestRoleId: string;
  let extraAdminWorkspaceMemberId: string | undefined;
  let privateViewId: string | undefined;
  let memberManager: Awaited<
    ReturnType<typeof arrangeMemberWithPermissionFlags>
  >;

  beforeAll(async () => {
    adminRoleId = (await findOneRoleByLabel({ label: 'Admin' })).id;
    guestRoleId = (await findOneRoleByLabel({ label: 'Guest' })).id;
    memberManager = await arrangeMemberWithPermissionFlags({
      permissionFlagKeys: [
        PermissionFlagType.ROLES,
        PermissionFlagType.WORKSPACE_MEMBERS,
      ],
    });
  });

  afterAll(async () => {
    await memberManager.cleanup();
  });

  beforeEach(async () => {
    await assignRoleToPhil({ roleId: adminRoleId });
  });

  afterEach(async () => {
    await reactivate(JANE);
    await reactivate(PHIL);
    await assignRoleToPhil({ roleId: guestRoleId });

    if (isDefined(extraAdminWorkspaceMemberId)) {
      await deleteUserFromWorkspace({
        input: { workspaceMemberIdToDelete: extraAdminWorkspaceMemberId },
        expectToFail: false,
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });
      extraAdminWorkspaceMemberId = undefined;
    }

    if (isDefined(privateViewId)) {
      await destroyOneView({ viewId: privateViewId });
      privateViewId = undefined;
    }
  });

  it('refuses to demote or remove the last admin who is not suspended', async () => {
    await suspend(JANE);

    const { errors: demotionErrors } = await assignRoleToPhil({
      roleId: guestRoleId,
      expectToFail: true,
      token: memberManager.token,
    });

    expect(demotionErrors[0].message).toBe(
      PermissionsExceptionMessage.CANNOT_UNASSIGN_LAST_ADMIN,
    );

    const { errors: removalErrors } = await deleteUserFromWorkspace({
      input: { workspaceMemberIdToDelete: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL },
      expectToFail: true,
      token: memberManager.token,
    });

    expect(removalErrors[0].message).toBe(
      PermissionsExceptionMessage.CANNOT_DELETE_LAST_ADMIN_USER,
    );
  });

  it('allows demoting a suspended admin while one active admin remains', async () => {
    await suspend(PHIL);

    const { data } = await assignRoleToPhil({ roleId: guestRoleId });

    expect(data.updateWorkspaceMemberRole.roles).toEqual([{ id: guestRoleId }]);
  });

  it('hands private views of a removed member to an admin who is not suspended', async () => {
    const activeAdmin = await signUpMember();

    extraAdminWorkspaceMemberId = activeAdmin.workspaceMemberId;

    const leavingMember = await signUpMember();

    await updateWorkspaceMemberRole({
      input: {
        workspaceMemberId: activeAdmin.workspaceMemberId,
        roleId: adminRoleId,
      },
    });

    privateViewId = await createOneViewOnObject({
      objectNameSingular: 'company',
      input: { name: 'Leaving member private view', isPrivate: true },
      token: leavingMember.token,
    });

    await suspend(JANE);
    await suspend(PHIL);

    await deleteUserFromWorkspace({
      input: { workspaceMemberIdToDelete: leavingMember.workspaceMemberId },
      expectToFail: false,
      token: memberManager.token,
    });

    expect(await findViewOwnership(privateViewId)).toEqual({
      isPrivate: true,
      createdByUserWorkspaceId: activeAdmin.userWorkspaceId,
    });
  });
});
