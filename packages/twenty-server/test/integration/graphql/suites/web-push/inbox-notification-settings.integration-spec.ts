import { gql } from 'graphql-tag';
import { ALLOWED_ORIGIN } from 'test/integration/graphql/suites/auth/user-sessions/constants/session-origins.constants';
import {
  extractSessionCookie,
  postMetadataOperationWithHeaders,
  signInWithCookieCapture,
} from 'test/integration/graphql/suites/auth/user-sessions/utils/sign-in-with-cookie-capture.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { isDefined } from 'twenty-shared/utils';

import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';

const updateInboxNotificationSettings = (cookieHeader: string) =>
  postMetadataOperationWithHeaders(
    {
      query: gql`
        mutation UpdateInboxNotificationSettings(
          $input: UpdateInboxNotificationSettingsInput!
        ) {
          updateInboxNotificationSettings(input: $input) {
            id
            isInboxNotificationPreviewEnabled
          }
        }
      `,
      variables: {
        input: { isInboxNotificationPreviewEnabled: false },
      },
    },
    { originHeader: ALLOWED_ORIGIN, cookieHeader },
  );

const signInCookieHeader = async (email: string) => {
  const sessionCookie = extractSessionCookie(
    await signInWithCookieCapture({ email, originHeader: ALLOWED_ORIGIN }),
  );

  if (!isDefined(sessionCookie)) {
    throw new Error('Expected a session cookie');
  }

  return sessionCookie.cookieHeader;
};

describe('inbox notification settings (integration)', () => {
  let updatedUserWorkspaceId: string | undefined;

  afterEach(async () => {
    if (!isDefined(updatedUserWorkspaceId)) {
      return;
    }

    await getCoreRepository<UserWorkspaceEntity>(UserWorkspaceEntity).update(
      { id: updatedUserWorkspaceId },
      { isInboxNotificationPreviewEnabled: true },
    );
    updatedUserWorkspaceId = undefined;
  });

  it('should save the settings on the caller user workspace', async () => {
    const response = await updateInboxNotificationSettings(
      await signInCookieHeader('tim@apple.dev'),
    );

    const updatedUserWorkspace =
      response.body.data.updateInboxNotificationSettings;

    updatedUserWorkspaceId = updatedUserWorkspace.id;

    const expectedSettings = { isInboxNotificationPreviewEnabled: false };

    expect(updatedUserWorkspace).toMatchObject(expectedSettings);
    expect(
      await getCoreRepository<UserWorkspaceEntity>(
        UserWorkspaceEntity,
      ).findOneByOrFail({ id: updatedUserWorkspace.id }),
    ).toMatchObject(expectedSettings);
  });
});
