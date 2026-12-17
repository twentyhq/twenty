import { isCalendarEventOrganizedByChannel } from 'src/modules/calendar/calendar-event-import-manager/utils/is-calendar-event-organized-by-channel.util';
import { type FetchedCalendarEventParticipant } from 'src/modules/calendar/common/types/fetched-calendar-event.type';

const CHANNEL_HANDLES = ['owner@example.com', 'alias@example.com'];

const buildParticipant = (
  overrides: Partial<FetchedCalendarEventParticipant>,
): FetchedCalendarEventParticipant => ({
  handle: 'john@example.com',
  displayName: 'John Doe',
  responseStatus: 'ACCEPTED',
  isOrganizer: false,
  ...overrides,
});

describe('isCalendarEventOrganizedByChannel', () => {
  it('matches the organizer handle even when the organizer is not among participants', () => {
    expect(
      isCalendarEventOrganizedByChannel({
        fetchedCalendarEvent: {
          organizerHandle: 'Alias@Example.com',
          participants: [buildParticipant({})],
        },
        channelHandles: CHANNEL_HANDLES,
      }),
    ).toBe(true);
  });

  it('trusts the organizer handle over participant flags', () => {
    expect(
      isCalendarEventOrganizedByChannel({
        fetchedCalendarEvent: {
          organizerHandle: 'john@example.com',
          participants: [
            buildParticipant({
              handle: 'owner@example.com',
              isOrganizer: true,
            }),
          ],
        },
        channelHandles: CHANNEL_HANDLES,
      }),
    ).toBe(false);
  });

  it('falls back to the organizer participant when the organizer handle is empty', () => {
    expect(
      isCalendarEventOrganizedByChannel({
        fetchedCalendarEvent: {
          organizerHandle: '',
          participants: [
            buildParticipant({
              handle: 'Owner@Example.com',
              isOrganizer: true,
            }),
          ],
        },
        channelHandles: CHANNEL_HANDLES,
      }),
    ).toBe(true);
  });

  it('is false when a channel handle attends without organizing', () => {
    expect(
      isCalendarEventOrganizedByChannel({
        fetchedCalendarEvent: {
          organizerHandle: '',
          participants: [
            buildParticipant({ isOrganizer: true }),
            buildParticipant({ handle: 'owner@example.com' }),
          ],
        },
        channelHandles: CHANNEL_HANDLES,
      }),
    ).toBe(false);
  });
});
