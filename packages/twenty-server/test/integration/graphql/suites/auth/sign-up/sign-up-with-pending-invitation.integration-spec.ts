import { randomUUID } from 'node:crypto';

import { deleteUser } from 'test/integration/graphql/utils/delete-user.util';
import { findCurrentUserAvailableWorkspacesOperationFactory } from 'test/integration/graphql/utils/find-current-user-available-workspaces-operation-factory.util';
import {
  deleteWorkspaceInvitationsByEmail,
  findWorkspaceInvitationsByEmail,
  seedWorkspaceInvitation,
} from 'test/integration/graphql/utils/seed-workspace-invitation.util';
import { signInOperationFactory } from 'test/integration/graphql/utils/sign-in-operation-factory.util';
import { signUpInWorkspaceOperationFactory } from 'test/integration/graphql/utils/sign-up-in-workspace-operation-factory.util';
import { signUp } from 'test/integration/graphql/utils/sign-up.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

import { type AvailableWorkspace } from 'src/engine/core-modules/auth/dto/available-workspaces.dto';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const PASSWORD = 'Pending-invitation-1';
const ONE_HOUR_IN_MS = 60 * 60 * 1000;

const signInAvailableWorkspacesForSignUp = async (email: string) => {
  const response = await makeMetadataApiRequest(
    signInOperationFactory({ email, password: PASSWORD }),
    undefined,
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.signIn.availableWorkspaces
    .availableWorkspacesForSignUp;
};

describe('signUp with a pending personal invitation (integration)', () => {
  let email: string;
  let inviteToken: string;
  let accessToken: string;
  let signUpAvailableWorkspacesForSignUp: AvailableWorkspace[];

  beforeEach(async () => {
    email = `pending-invite-${randomUUID()}@example.com`;
    inviteToken = `pending-invite-token-${randomUUID()}`;

    await seedWorkspaceInvitation({
      email,
      value: inviteToken,
      expiresAt: new Date(Date.now() + ONE_HOUR_IN_MS),
    });

    const { data } = await signUp({
      input: { email, password: PASSWORD },
      expectToFail: false,
    });

    accessToken = data.signUp.tokens.accessOrWorkspaceAgnosticToken.token;
    signUpAvailableWorkspacesForSignUp =
      data.signUp.availableWorkspaces.availableWorkspacesForSignUp;
  });

  afterEach(async () => {
    await deleteUser({ accessToken, expectToFail: false });
    await deleteWorkspaceInvitationsByEmail({ email });
  });

  it('does not list the invitation while the email is unverified', async () => {
    expect(signUpAvailableWorkspacesForSignUp).toEqual([]);

    const currentUserResponse = await makeMetadataApiRequest(
      findCurrentUserAvailableWorkspacesOperationFactory(),
      accessToken,
    );

    expect(currentUserResponse.body.errors).toBeUndefined();
    expect(
      currentUserResponse.body.data.currentUser.availableWorkspaces
        .availableWorkspacesForSignUp,
    ).toEqual([]);
  });

  it('lists the invitation once the email is verified', async () => {
    await testDataSource.query(
      'UPDATE core."user" SET "isEmailVerified" = true WHERE email = $1',
      [email],
    );

    expect(await signInAvailableWorkspacesForSignUp(email)).toEqual([
      { id: SEED_APPLE_WORKSPACE_ID, personalInviteToken: inviteToken },
    ]);
  });

  it('still joins the workspace through the invitation link while unverified', async () => {
    const response = await makeMetadataApiRequest(
      signUpInWorkspaceOperationFactory({
        email,
        password: PASSWORD,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        workspacePersonalInviteToken: inviteToken,
      }),
      undefined,
    );

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.signUpInWorkspace.workspace.id).toBe(
      SEED_APPLE_WORKSPACE_ID,
    );
    expect(await findWorkspaceInvitationsByEmail({ email })).toHaveLength(0);
  });

  it('lets a member sign in with an invitation link sent to someone else', async () => {
    const response = await makeMetadataApiRequest(
      signUpInWorkspaceOperationFactory({
        email: 'tim@apple.dev',
        password: 'tim@apple.dev',
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        workspacePersonalInviteToken: inviteToken,
      }),
      undefined,
    );

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.signUpInWorkspace.workspace.id).toBe(
      SEED_APPLE_WORKSPACE_ID,
    );
    expect(await findWorkspaceInvitationsByEmail({ email })).toHaveLength(1);
  });

  it('joins a verified user through the invitation for their email when the link is outdated', async () => {
    await testDataSource.query(
      'UPDATE core."user" SET "isEmailVerified" = true WHERE email = $1',
      [email],
    );

    const response = await makeMetadataApiRequest(
      signUpInWorkspaceOperationFactory({
        email,
        password: PASSWORD,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        workspacePersonalInviteToken: `outdated-invite-token-${randomUUID()}`,
      }),
      undefined,
    );

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.signUpInWorkspace.workspace.id).toBe(
      SEED_APPLE_WORKSPACE_ID,
    );
    expect(await findWorkspaceInvitationsByEmail({ email })).toHaveLength(0);
  });

  it('does not join an unverified user when the link is outdated', async () => {
    const response = await makeMetadataApiRequest(
      signUpInWorkspaceOperationFactory({
        email,
        password: PASSWORD,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        workspacePersonalInviteToken: `outdated-invite-token-${randomUUID()}`,
      }),
      undefined,
    );

    expect(response.body.data?.signUpInWorkspace).toBeFalsy();
    expect(await findWorkspaceInvitationsByEmail({ email })).toHaveLength(1);
  });

  describe('when password sign-in is only allowed through SSO bypass', () => {
    beforeEach(async () => {
      await testDataSource.query(
        'UPDATE core.workspace SET "isPasswordAuthEnabled" = false, "isPasswordAuthBypassEnabled" = true WHERE id = $1',
        [SEED_APPLE_WORKSPACE_ID],
      );
    });

    afterEach(async () => {
      await testDataSource.query(
        'UPDATE core.workspace SET "isPasswordAuthEnabled" = true, "isPasswordAuthBypassEnabled" = false WHERE id = $1',
        [SEED_APPLE_WORKSPACE_ID],
      );
    });

    it('lets a member allowed to bypass SSO sign in from an invitation link', async () => {
      const response = await makeMetadataApiRequest(
        signUpInWorkspaceOperationFactory({
          email: 'tim@apple.dev',
          password: 'tim@apple.dev',
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          workspacePersonalInviteToken: inviteToken,
        }),
        undefined,
      );

      expect(response.body.errors).toBeUndefined();
      expect(response.body.data.signUpInWorkspace.workspace.id).toBe(
        SEED_APPLE_WORKSPACE_ID,
      );
    });

    it('refuses an invited user who cannot bypass SSO', async () => {
      const response = await makeMetadataApiRequest(
        signUpInWorkspaceOperationFactory({
          email,
          password: PASSWORD,
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          workspacePersonalInviteToken: inviteToken,
        }),
        undefined,
      );

      expect(response.body.data?.signUpInWorkspace).toBeFalsy();
      expect(await findWorkspaceInvitationsByEmail({ email })).toHaveLength(1);
    });
  });
});
