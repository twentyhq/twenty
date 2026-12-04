import { isWritableCalDavCalendar } from 'src/modules/calendar/calendar-event-creation-manager/drivers/utils/is-writable-caldav-calendar.util';

describe('isWritableCalDavCalendar', () => {
  it('rejects a calendar granting only read privileges', () => {
    expect(
      isWritableCalDavCalendar({
        projectedProps: {
          currentUserPrivilegeSet: {
            privilege: [
              { read: {} },
              { readCurrentUserPrivilegeSet: {} },
              { writeProperties: {} },
              { writeContent: {} },
            ],
          },
        },
      }),
    ).toBe(false);
  });

  it.each(['write', 'bind', 'all'])(
    'accepts a calendar granting %s',
    (privilege) => {
      expect(
        isWritableCalDavCalendar({
          projectedProps: {
            currentUserPrivilegeSet: {
              privilege: [{ read: {} }, { [privilege]: {} }],
            },
          },
        }),
      ).toBe(true);
    },
  );

  it('accepts a single privilege element parsed as an object', () => {
    expect(
      isWritableCalDavCalendar({
        projectedProps: { currentUserPrivilegeSet: { privilege: { all: {} } } },
      }),
    ).toBe(true);
  });

  it('assumes writable when the server does not report privileges', () => {
    expect(isWritableCalDavCalendar({})).toBe(true);
  });
});
