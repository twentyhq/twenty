import { getCalendarEventIdsOrganizedByChannel } from 'src/modules/calendar/calendar-event-import-manager/utils/get-calendar-event-ids-organized-by-channel.util';
import { type FetchedParticipantWithCalendarEventId } from 'src/modules/calendar/common/types/fetched-participant-with-calendar-event-id.type';

const buildParticipant = (
  overrides: Partial<FetchedParticipantWithCalendarEventId>,
): FetchedParticipantWithCalendarEventId => ({
  calendarEventId: 'calendar-event-id',
  handle: 'john@example.com',
  displayName: 'John Doe',
  responseStatus: 'ACCEPTED',
  isOrganizer: false,
  ...overrides,
});

describe('getCalendarEventIdsOrganizedByChannel', () => {
  it('returns events whose organizer is one of the channel handles, ignoring case', () => {
    const calendarEventIds = getCalendarEventIdsOrganizedByChannel({
      participants: [
        buildParticipant({
          calendarEventId: 'organized-by-channel',
          handle: 'Owner@Example.com',
          isOrganizer: true,
        }),
        buildParticipant({
          calendarEventId: 'organized-by-alias',
          handle: 'alias@example.com',
          isOrganizer: true,
        }),
        buildParticipant({
          calendarEventId: 'organized-by-someone-else',
          handle: 'john@example.com',
          isOrganizer: true,
        }),
        buildParticipant({
          calendarEventId: 'organized-by-someone-else',
          handle: 'owner@example.com',
          isOrganizer: false,
        }),
      ],
      channelHandles: ['owner@example.com', 'alias@example.com'],
    });

    expect(calendarEventIds).toEqual(
      new Set(['organized-by-channel', 'organized-by-alias']),
    );
  });
});
