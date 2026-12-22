import { randomUUID } from 'node:crypto';

import { type gmail_v1 } from 'googleapis';
import gql from 'graphql-tag';
import {
  ConnectedAccountProvider,
  MessageChannelContactAutoCreationPolicy,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';

import { gmailMessage } from 'test/integration/google/mocks/gmail-message.util';
import { googleCalendarEvent } from 'test/integration/google/mocks/google-calendar-event.util';
import { setupGoogleMock } from 'test/integration/google/mocks/setup-google-mock.util';
import { deleteUser } from 'test/integration/graphql/utils/delete-user.util';
import { signUpInWorkspaceAndGetAccessToken } from 'test/integration/graphql/utils/sign-up-in-workspace-and-get-access-token.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { connectMessagingAccount } from 'test/integration/utils/connect-messaging-account.util';
import { findRecordNodesByFilter } from 'test/integration/utils/find-records-by-filter.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { runCalendarChannelEventsImport } from 'test/integration/utils/run-calendar-channel-events-import.util';
import { runCalendarChannelListFetch } from 'test/integration/utils/run-calendar-channel-list-fetch.util';
import { runMessageChannelSync } from 'test/integration/utils/run-message-channel-sync.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

const HANDLE = `mailbox-${randomUUID()}@apple.dev`;
const JOINER_EMAIL = `joiner-${randomUUID()}@example.com`;
const JOINER_NEW_EMAIL = `joiner-new-${randomUUID()}@example.com`;

const findLinkedWorkspaceMemberIds = async ({
  objectMetadataSingularName,
  handle,
}: {
  objectMetadataSingularName: 'messageParticipant' | 'calendarEventParticipant';
  handle: string;
}) => {
  const participants = await findRecordNodesByFilter<{
    workspaceMemberId: string | null;
  }>(
    objectMetadataSingularName,
    `${objectMetadataSingularName}s`,
    'workspaceMemberId',
    { handle: { eq: handle } },
  );

  return participants.map(({ workspaceMemberId }) => workspaceMemberId);
};

describe('Linking participants to workspace members (integration)', () => {
  const inbox: gmail_v1.Schema$Message[] = [JOINER_EMAIL, JOINER_NEW_EMAIL].map(
    (from) => gmailMessage({ from, to: HANDLE }),
  );

  const gmail = setupGoogleMock({ handle: HANDLE, inbox });

  let channel: Awaited<ReturnType<typeof connectMessagingAccount>>;
  let joinerAccessToken: string | undefined;

  beforeAll(async () => {
    channel = await connectMessagingAccount({
      provider: ConnectedAccountProvider.GOOGLE,
      handle: HANDLE,
    });

    await getCoreRepository<MessageChannelEntity>(MessageChannelEntity).update(
      { id: channel.channelId },
      {
        isContactAutoCreationEnabled: false,
        contactAutoCreationPolicy: MessageChannelContactAutoCreationPolicy.NONE,
      },
    );
    await getCoreRepository<CalendarChannelEntity>(
      CalendarChannelEntity,
    ).update(
      { id: channel.calendarChannelId },
      { isContactAutoCreationEnabled: false },
    );

    await runMessageChannelSync(channel.channelId);

    gmail.serveCalendarEvents([
      googleCalendarEvent({
        summary: `Calendar event ${randomUUID()}`,
        attendees: [{ email: JOINER_EMAIL }],
      }),
    ]);

    await runCalendarChannelListFetch(channel.calendarChannelId);
    await runCalendarChannelEventsImport(channel.calendarChannelId);
  }, 180000);

  afterAll(async () => {
    if (isDefined(joinerAccessToken)) {
      await deleteUser({ accessToken: joinerAccessToken, expectToFail: false });
    }

    await channel?.cleanup();
  });

  it('links earlier mail and meetings of a member who joins, then of their new login, keeping both', async () => {
    joinerAccessToken = await signUpInWorkspaceAndGetAccessToken(JOINER_EMAIL);
    await waitForAllJobsToFinish();

    const [joiner] = await findRecordNodesByFilter<{ id: string }>(
      'workspaceMember',
      'workspaceMembers',
      'id',
      { userEmail: { eq: JOINER_EMAIL } },
    );

    expect(
      await findLinkedWorkspaceMemberIds({
        objectMetadataSingularName: 'messageParticipant',
        handle: JOINER_EMAIL,
      }),
    ).toEqual([joiner.id]);
    expect(
      await findLinkedWorkspaceMemberIds({
        objectMetadataSingularName: 'calendarEventParticipant',
        handle: JOINER_EMAIL,
      }),
    ).toEqual([joiner.id]);

    const updateResponse = await makeMetadataApiRequest(
      {
        query: gql`
          mutation UpdateUserEmail($newEmail: String!) {
            updateUserEmail(newEmail: $newEmail)
          }
        `,
        variables: { newEmail: JOINER_NEW_EMAIL },
      },
      joinerAccessToken,
    );

    expect(updateResponse.body.errors).toBeUndefined();
    await waitForAllJobsToFinish();

    expect(
      await findLinkedWorkspaceMemberIds({
        objectMetadataSingularName: 'messageParticipant',
        handle: JOINER_NEW_EMAIL,
      }),
    ).toEqual([joiner.id]);
    expect(
      await findLinkedWorkspaceMemberIds({
        objectMetadataSingularName: 'messageParticipant',
        handle: JOINER_EMAIL,
      }),
    ).toEqual([joiner.id]);
  }, 120000);
});
