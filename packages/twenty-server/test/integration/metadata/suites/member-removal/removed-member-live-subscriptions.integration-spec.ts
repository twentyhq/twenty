import { randomUUID } from 'node:crypto';

import { currentUser } from 'test/integration/graphql/suites/user-session/utils/current-user.util';
import { deleteUserFromWorkspace } from 'test/integration/graphql/suites/user-session/utils/delete-user-from-workspace.util';
import { signUpInWorkspaceAndGetAccessToken } from 'test/integration/graphql/utils/sign-up-in-workspace-and-get-access-token.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type SubscriberMembershipService } from 'src/engine/subscriptions/subscriber-membership.service';

describe('live subscriptions of a removed member', () => {
  it('end once the member is removed from the workspace', async () => {
    const token = await signUpInWorkspaceAndGetAccessToken(
      `removed-member-${randomUUID()}@example.com`,
    );
    const { data } = await currentUser({
      token,
      gqlFields: 'currentUserWorkspace { id } workspaceMember { id }',
      expectToFail: false,
    });
    const userWorkspaceId = data.currentUser.currentUserWorkspace?.id;
    const membershipService =
      getAppProviderByClassName<SubscriberMembershipService>(
        'SubscriberMembershipService',
      );

    expect(await membershipService.hasEnded(userWorkspaceId)).toBe(false);

    await deleteUserFromWorkspace({
      input: { workspaceMemberIdToDelete: data.currentUser.workspaceMember.id },
      expectToFail: false,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(await membershipService.hasEnded(userWorkspaceId)).toBe(true);
  });
});
