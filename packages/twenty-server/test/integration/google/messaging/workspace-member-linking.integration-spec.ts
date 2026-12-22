import { randomUUID } from 'node:crypto';

import { type gmail_v1 } from 'googleapis';
import gql from 'graphql-tag';
import {
  ConnectedAccountProvider,
  MessageChannelContactAutoCreationPolicy,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

import { gmailMessage } from 'test/integration/google/mocks/gmail-message.util';
import { googleCalendarEvent } from 'test/integration/google/mocks/google-calendar-event.util';
import { setupGoogleMock } from 'test/integration/google/mocks/setup-google-mock.util';
import { deleteUser } from 'test/integration/graphql/utils/delete-user.util';
import { signUpInWorkspaceAndGetAccessToken } from 'test/integration/graphql/utils/sign-up-in-workspace-and-get-access-token.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { connectMessagingAccount } from 'test/integration/utils/connect-messaging-account.util';
import { findCreatedPeopleEmails } from 'test/integration/utils/find-imported-records.util';
import { findRecordNodesByFilter } from 'test/integration/utils/find-records-by-filter.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { disconnectConnectedAccount } from 'test/integration/utils/query-messaging.util';
import { resetMessageChannelSyncState } from 'test/integration/utils/reset-channel-sync-state.util';
import { runCalendarChannelEventsImport } from 'test/integration/utils/run-calendar-channel-events-import.util';
import { runCalendarChannelListFetch } from 'test/integration/utils/run-calendar-channel-list-fetch.util';
import { runMessageChannelSync } from 'test/integration/utils/run-message-channel-sync.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

const HANDLE = `mailbox-${randomUUID()}@apple.dev`;
const SIDE_HANDLE = `side-${randomUUID()}@acme.com`;
const VERIFIED_ALIAS = `alias-${randomUUID()}@acme.com`;
const PENDING_ALIAS = `pending-${randomUUID()}@acme.com`;
const ROLE_ALIAS = `support@${randomUUID()}.com`;
const JOINER_EMAIL = `joiner-${randomUUID()}@example.com`;
const JOINER_NEW_EMAIL = `joiner-new-${randomUUID()}@example.com`;

const { JANE, TIM } = WORKSPACE_MEMBER_DATA_SEED_IDS;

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
  const inbox: gmail_v1.Schema$Message[] = [
    SIDE_HANDLE,
    VERIFIED_ALIAS,
    PENDING_ALIAS,
    ROLE_ALIAS,
    JOINER_EMAIL,
    JOINER_NEW_EMAIL,
  ].map((from) => gmailMessage({ from, to: HANDLE }));

  const gmail = setupGoogleMock({ handle: HANDLE, inbox });

  let channel: Awaited<ReturnType<typeof connectMessagingAccount>>;
  let sideChannel: Awaited<ReturnType<typeof connectMessagingAccount>>;
  let joinerAccessToken: string | undefined;

  const importMessageFrom = async (from: string) => {
    inbox.push(gmailMessage({ from, to: HANDLE }));
    gmail.serveMessageList(inbox);

    await resetMessageChannelSyncState(channel.channelId, '');
    await runMessageChannelSync(channel.channelId);
    await waitForAllJobsToFinish();
  };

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
        excludeGroupEmails: false,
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
        attendees: [{ email: SIDE_HANDLE }, { email: JOINER_EMAIL }],
      }),
    ]);

    await runCalendarChannelListFetch(channel.calendarChannelId);
    await runCalendarChannelEventsImport(channel.calendarChannelId);
  }, 180000);

  afterAll(async () => {
    if (isDefined(joinerAccessToken)) {
      await deleteUser({ accessToken: joinerAccessToken, expectToFail: false });
    }

    await sideChannel?.cleanup();
    await channel?.cleanup();
  });

  it('links earlier mail and meetings once the member connects the address', async () => {
    expect(
      await findLinkedWorkspaceMemberIds({
        objectMetadataSingularName: 'messageParticipant',
        handle: SIDE_HANDLE,
      }),
    ).toEqual([null]);
    expect(
      await findLinkedWorkspaceMemberIds({
        objectMetadataSingularName: 'calendarEventParticipant',
        handle: SIDE_HANDLE,
      }),
    ).toEqual([null]);

    gmail.actAsAccount(SIDE_HANDLE, {
      aliases: [VERIFIED_ALIAS, ROLE_ALIAS],
      pendingAliases: [PENDING_ALIAS],
    });

    sideChannel = await connectMessagingAccount({
      provider: ConnectedAccountProvider.GOOGLE,
      handle: SIDE_HANDLE,
    });

    gmail.actAsAccount(HANDLE);

    expect(
      await findLinkedWorkspaceMemberIds({
        objectMetadataSingularName: 'messageParticipant',
        handle: SIDE_HANDLE,
      }),
    ).toEqual([JANE]);
    expect(
      await findLinkedWorkspaceMemberIds({
        objectMetadataSingularName: 'calendarEventParticipant',
        handle: SIDE_HANDLE,
      }),
    ).toEqual([JANE]);
  }, 120000);

  it('links verified aliases, but neither unverified nor role addresses', async () => {
    expect(
      await findLinkedWorkspaceMemberIds({
        objectMetadataSingularName: 'messageParticipant',
        handle: VERIFIED_ALIAS,
      }),
    ).toEqual([JANE]);
    expect(
      await findLinkedWorkspaceMemberIds({
        objectMetadataSingularName: 'messageParticipant',
        handle: PENDING_ALIAS,
      }),
    ).toEqual([null]);
    expect(
      await findLinkedWorkspaceMemberIds({
        objectMetadataSingularName: 'messageParticipant',
        handle: ROLE_ALIAS,
      }),
    ).toEqual([null]);
  }, 60000);

  it('keeps the links when the account is disconnected', async () => {
    await disconnectConnectedAccount(sideChannel.connectedAccountId);
    await waitForAllJobsToFinish();

    expect(
      await findLinkedWorkspaceMemberIds({
        objectMetadataSingularName: 'messageParticipant',
        handle: SIDE_HANDLE,
      }),
    ).toEqual([JANE]);
    expect(
      await findLinkedWorkspaceMemberIds({
        objectMetadataSingularName: 'calendarEventParticipant',
        handle: SIDE_HANDLE,
      }),
    ).toEqual([JANE]);
  }, 60000);

  it('links new mail from an address a teammate connected without creating a contact', async () => {
    const teammateHandle = `teammate-${randomUUID()}@acme.com`;
    const outsider = `outsider-${randomUUID()}@acme.com`;
    const connectedAccountRepository =
      getCoreRepository<ConnectedAccountEntity>(ConnectedAccountEntity);

    const { id } = await connectedAccountRepository.save({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
      provider: ConnectedAccountProvider.GOOGLE,
      handle: teammateHandle,
    });

    try {
      await getCoreRepository<MessageChannelEntity>(
        MessageChannelEntity,
      ).update(
        { id: channel.channelId },
        {
          isContactAutoCreationEnabled: true,
          contactAutoCreationPolicy:
            MessageChannelContactAutoCreationPolicy.SENT_AND_RECEIVED,
        },
      );

      await importMessageFrom(outsider);
      await importMessageFrom(teammateHandle);

      expect(await findCreatedPeopleEmails([outsider, teammateHandle])).toEqual(
        [outsider],
      );
      expect(
        await findLinkedWorkspaceMemberIds({
          objectMetadataSingularName: 'messageParticipant',
          handle: teammateHandle,
        }),
      ).toEqual([TIM]);
    } finally {
      await connectedAccountRepository.delete({ id });
    }
  }, 120000);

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
