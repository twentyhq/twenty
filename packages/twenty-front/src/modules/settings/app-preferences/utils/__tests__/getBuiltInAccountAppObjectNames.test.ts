import { getBuiltInAccountAppObjectNames } from '@/settings/app-preferences/utils/getBuiltInAccountAppObjectNames';

describe('getBuiltInAccountAppObjectNames', () => {
  it('lists email and calendar objects for an app that syncs both', () => {
    expect(
      getBuiltInAccountAppObjectNames({ hasEmails: true, hasCalendar: true }),
    ).toEqual([
      'message',
      'messageThread',
      'messageParticipant',
      'calendarEvent',
      'calendarEventParticipant',
    ]);
  });

  it('lists only email objects for an app without calendar', () => {
    expect(
      getBuiltInAccountAppObjectNames({ hasEmails: true, hasCalendar: false }),
    ).toEqual(['message', 'messageThread', 'messageParticipant']);
  });
});
