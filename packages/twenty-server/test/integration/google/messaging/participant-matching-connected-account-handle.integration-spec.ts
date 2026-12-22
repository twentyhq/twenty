import { randomUUID } from 'node:crypto';

import {
  ConnectedAccountProvider,
  MessageChannelContactAutoCreationPolicy,
} from 'twenty-shared/types';

import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

import { googleCalendarEvent } from 'test/integration/google/mocks/google-calendar-event.util';
import { gmailMessage } from 'test/integration/google/mocks/gmail-message.util';
import { setupGoogleMock } from 'test/integration/google/mocks/setup-google-mock.util';
import { connectMessagingAccount } from 'test/integration/utils/connect-messaging-account.util';
import { findRecordNodesByFilter } from 'test/integration/utils/find-records-by-filter.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { runCalendarChannelEventsImport } from 'test/integration/utils/run-calendar-channel-events-import.util';
import { runCalendarChannelListFetch } from 'test/integration/utils/run-calendar-channel-list-fetch.util';
import { runMessageChannelSync } from 'test/integration/utils/run-message-channel-sync.util';

// Differs from the login email of the member who connects it
const HANDLE = `jane-${randomUUID()}@side-project.test`;
const EXTERNAL_HANDLE = `external-${randomUUID()}@customer.test`;
const EXTERNAL_ATTENDEE = `attendee-${randomUUID()}@customer.test`;

const findParticipantWorkspaceMemberIds = async ({
  objectMetadataSingularName,
  objectMetadataPluralName,
  handle,
}: {
  objectMetadataSingularName: string;
  objectMetadataPluralName: string;
  handle: string;
}) => {
  const participants = await findRecordNodesByFilter<{
    workspaceMemberId: string | null;
  }>(
    objectMetadataSingularName,
    objectMetadataPluralName,
    'workspaceMemberId',
    {
      handle: { eq: handle },
    },
  );

  return participants.map((participant) => participant.workspaceMemberId);
};

describe('Participant matching on the address of a connected account (integration)', () => {
  const google = setupGoogleMock({
    handle: HANDLE,
    inbox: [gmailMessage({ from: HANDLE, to: EXTERNAL_HANDLE })],
  });

  let channel: Awaited<ReturnType<typeof connectMessagingAccount>>;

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

    google.serveCalendarEvents([
      googleCalendarEvent({
        summary: `Calendar event ${randomUUID()}`,
        attendees: [{ email: HANDLE }, { email: EXTERNAL_ATTENDEE }],
      }),
    ]);

    await runCalendarChannelListFetch(channel.calendarChannelId);
    await runCalendarChannelEventsImport(channel.calendarChannelId);
  }, 180000);

  afterAll(async () => {
    await channel?.cleanup();
  });

  it('links message participants on the connected address to the member who connected it', async () => {
    expect(
      await findParticipantWorkspaceMemberIds({
        objectMetadataSingularName: 'messageParticipant',
        objectMetadataPluralName: 'messageParticipants',
        handle: HANDLE,
      }),
    ).toEqual([WORKSPACE_MEMBER_DATA_SEED_IDS.JANE]);

    expect(
      await findParticipantWorkspaceMemberIds({
        objectMetadataSingularName: 'messageParticipant',
        objectMetadataPluralName: 'messageParticipants',
        handle: EXTERNAL_HANDLE,
      }),
    ).toEqual([null]);
  }, 60000);

  it('links calendar event participants on the connected address to the member who connected it', async () => {
    expect(
      await findParticipantWorkspaceMemberIds({
        objectMetadataSingularName: 'calendarEventParticipant',
        objectMetadataPluralName: 'calendarEventParticipants',
        handle: HANDLE,
      }),
    ).toEqual([WORKSPACE_MEMBER_DATA_SEED_IDS.JANE]);

    expect(
      await findParticipantWorkspaceMemberIds({
        objectMetadataSingularName: 'calendarEventParticipant',
        objectMetadataPluralName: 'calendarEventParticipants',
        handle: EXTERNAL_ATTENDEE,
      }),
    ).toEqual([null]);
  }, 60000);
});
