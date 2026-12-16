import { type DAVCalendar } from 'tsdav';

import { pickCalDavEventCreationCalendar } from 'src/modules/calendar/calendar-event-creation-manager/drivers/utils/pick-caldav-event-creation-calendar.util';

const buildCalendar = (url: string, privilege?: unknown): DAVCalendar => ({
  url,
  projectedProps: { currentUserPrivilegeSet: { privilege } },
});

const nextcloudBirthdayCalendar = buildCalendar('/contact_birthdays/', [
  { writeProperties: {} },
  { read: {} },
  { readAcl: {} },
  { readCurrentUserPrivilegeSet: {} },
  { readFreeBusy: {} },
]);

describe('pickCalDavEventCreationCalendar', () => {
  it('skips the read-only Nextcloud birthday calendar listed first', () => {
    const personalCalendar = buildCalendar('/personal/', [
      { read: {} },
      { write: {} },
      { bind: {} },
    ]);

    expect(
      pickCalDavEventCreationCalendar([
        nextcloudBirthdayCalendar,
        personalCalendar,
      ]),
    ).toBe(personalCalendar);
  });

  it('skips a calendar that only allows editing existing events', () => {
    const editOnlyCalendar = buildCalendar('/edit-only/', [
      { read: {} },
      { writeContent: {} },
    ]);
    const bindCalendar = buildCalendar('/bind/', [{ read: {} }, { bind: {} }]);

    expect(
      pickCalDavEventCreationCalendar([editOnlyCalendar, bindCalendar]),
    ).toBe(bindCalendar);
  });

  it('reads a privilege set holding a single privilege', () => {
    const ownedCalendar = buildCalendar('/owned/', { all: {} });

    expect(
      pickCalDavEventCreationCalendar([
        nextcloudBirthdayCalendar,
        ownedCalendar,
      ]),
    ).toBe(ownedCalendar);
  });

  it('falls back to the first calendar when the server does not report privileges', () => {
    const firstCalendar: DAVCalendar = { url: '/first/' };

    expect(
      pickCalDavEventCreationCalendar([firstCalendar, { url: '/second/' }]),
    ).toBe(firstCalendar);
  });
});
