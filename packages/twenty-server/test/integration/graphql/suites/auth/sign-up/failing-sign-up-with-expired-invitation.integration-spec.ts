import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import {
  deleteWorkspaceInvitationsByEmail,
  seedWorkspaceInvitation,
} from 'test/integration/graphql/utils/seed-workspace-invitation.util';
import { setEmailVerificationRequired } from 'test/integration/graphql/utils/set-email-verification-required.util';
import { signUpInWorkspaceOperationFactory } from 'test/integration/graphql/utils/sign-up-in-workspace-operation-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const ONE_HOUR_IN_MS = 60 * 60 * 1000;

describe('signUpInWorkspace with an expired personal invitation (integration)', () => {
  const email = `expired-invite-signup-${Date.now()}@example.com`;
  const token = `expired-invite-signup-token-${Date.now()}`;

  beforeAll(() =>
    seedWorkspaceInvitation({
      email,
      value: token,
      expiresAt: new Date(Date.now() - ONE_HOUR_IN_MS),
    }),
  );

  afterAll(() => deleteWorkspaceInvitationsByEmail({ email }));

  it('denies access when the personal invitation is expired', async () => {
    const response = await makeMetadataApiRequest(
      signUpInWorkspaceOperationFactory({
        email,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        workspacePersonalInviteToken: token,
      }),
      undefined,
    );

    expect(response.body.data?.signUpInWorkspace).toBeFalsy();
    expectOneNotInternalServerErrorSnapshot({ errors: response.body.errors });
  });

  it('denies access without the invitation token when email verification is required', async () => {
    await setEmailVerificationRequired(true);

    try {
      const response = await makeMetadataApiRequest(
        signUpInWorkspaceOperationFactory({
          email,
          workspaceId: SEED_APPLE_WORKSPACE_ID,
        }),
        undefined,
      );

      expect(response.body.data?.signUpInWorkspace).toBeFalsy();
      expectOneNotInternalServerErrorSnapshot({
        errors: response.body.errors,
      });
    } finally {
      await setEmailVerificationRequired(false);
    }
  });
});
