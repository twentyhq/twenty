import { CalendarChannelContactAutoCreationPolicy } from 'twenty-shared/types';

import { buildContactsToCreateFromCalendarEventParticipants } from 'src/modules/calendar/calendar-event-participant-manager/utils/build-contacts-to-create-from-calendar-event-participants.util';

const ORGANIZED_EVENT_ID = 'organized-event-id';
const INVITED_EVENT_ID = 'invited-event-id';

const PARTICIPANTS = [
  {
    calendarEventId: ORGANIZED_EVENT_ID,
    handle: 'guest@acme.com',
    displayName: 'Guest',
  },
  {
    calendarEventId: INVITED_EVENT_ID,
    handle: 'host@acme.com',
    displayName: null,
  },
];

const buildContactsToCreate = (
  contactAutoCreationPolicy: CalendarChannelContactAutoCreationPolicy,
) =>
  buildContactsToCreateFromCalendarEventParticipants({
    participants: PARTICIPANTS,
    resourceHandles: [],
    contactAutoCreationPolicy,
    calendarEventIdsOrganizedByChannel: new Set([ORGANIZED_EVENT_ID]),
  });

describe('buildContactsToCreateFromCalendarEventParticipants', () => {
  it('creates contacts from every event with AS_PARTICIPANT_AND_ORGANIZER', () => {
    expect(
      buildContactsToCreate(
        CalendarChannelContactAutoCreationPolicy.AS_PARTICIPANT_AND_ORGANIZER,
      ),
    ).toEqual([
      { handle: 'guest@acme.com', displayName: 'Guest' },
      { handle: 'host@acme.com', displayName: 'host@acme.com' },
    ]);
  });

  it('creates contacts only from events the channel organized with AS_ORGANIZER', () => {
    expect(
      buildContactsToCreate(
        CalendarChannelContactAutoCreationPolicy.AS_ORGANIZER,
      ),
    ).toEqual([{ handle: 'guest@acme.com', displayName: 'Guest' }]);
  });

  it('creates contacts only from events the channel was invited to with AS_PARTICIPANT', () => {
    expect(
      buildContactsToCreate(
        CalendarChannelContactAutoCreationPolicy.AS_PARTICIPANT,
      ),
    ).toEqual([{ handle: 'host@acme.com', displayName: 'host@acme.com' }]);
  });

  it('creates no contacts with NONE', () => {
    expect(
      buildContactsToCreate(CalendarChannelContactAutoCreationPolicy.NONE),
    ).toEqual([]);
  });

  it('skips resource handles', () => {
    expect(
      buildContactsToCreateFromCalendarEventParticipants({
        participants: PARTICIPANTS,
        resourceHandles: ['host@acme.com'],
        contactAutoCreationPolicy:
          CalendarChannelContactAutoCreationPolicy.AS_PARTICIPANT_AND_ORGANIZER,
        calendarEventIdsOrganizedByChannel: new Set(),
      }),
    ).toEqual([{ handle: 'guest@acme.com', displayName: 'Guest' }]);
  });

  it('skips participants without a handle', () => {
    expect(
      buildContactsToCreateFromCalendarEventParticipants({
        participants: [
          ...PARTICIPANTS,
          {
            calendarEventId: INVITED_EVENT_ID,
            handle: null,
            displayName: 'No Email',
          },
        ],
        resourceHandles: [],
        contactAutoCreationPolicy:
          CalendarChannelContactAutoCreationPolicy.AS_PARTICIPANT_AND_ORGANIZER,
        calendarEventIdsOrganizedByChannel: new Set(),
      }),
    ).toEqual([
      { handle: 'guest@acme.com', displayName: 'Guest' },
      { handle: 'host@acme.com', displayName: 'host@acme.com' },
    ]);
  });
});
