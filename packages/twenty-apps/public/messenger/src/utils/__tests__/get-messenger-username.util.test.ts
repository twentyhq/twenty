import { describe, expect, it } from 'vitest';

import { getMessengerUsername } from 'src/utils/get-messenger-username.util';

describe('getMessengerUsername', () => {
  it.each([
    ['twentycrm', 'twentycrm'],
    ['@Twenty.CRM', 'twenty.crm'],
    ['https://www.facebook.com/twenty.crm/', 'twenty.crm'],
    ['facebook.com/twentycrm?ref=bookmarks', 'twentycrm'],
    ['http://m.facebook.com/twentycrm#posts', 'twentycrm'],
    ['https://www.facebook.com/profile.php?id=100012345678', '100012345678'],
    ['https://www.messenger.com/t/100012345678/', '100012345678'],
    ['m.me/twentycrm', 'twentycrm'],
  ])('reads %s as %s', (value, username) => {
    expect(getMessengerUsername(value)).toBe(username);
  });

  it.each([
    undefined,
    '',
    'not a username',
    'https://www.facebook.com/',
    'https://www.facebook.com/profile.php',
    'https://example.com/twentycrm',
    'twenty_crm',
    'a'.repeat(51),
  ])('reads no username from %o', (value) => {
    expect(getMessengerUsername(value)).toBeUndefined();
  });
});
