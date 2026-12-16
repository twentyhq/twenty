import { describe, expect, it } from 'vitest';

import { getInstagramUsername } from 'src/utils/get-instagram-username.util';

describe('getInstagramUsername', () => {
  it.each([
    ['twentycrm', 'twentycrm'],
    ['@Twenty.CRM', 'twenty.crm'],
    ['https://www.instagram.com/twenty_crm/', 'twenty_crm'],
    ['instagram.com/twentycrm?igsh=abc', 'twentycrm'],
    ['http://m.instagram.com/twentycrm#posts', 'twentycrm'],
  ])('reads %s as %s', (value, username) => {
    expect(getInstagramUsername(value)).toBe(username);
  });

  it.each([
    undefined,
    '',
    'not a username',
    'https://www.instagram.com/',
    'https://example.com/twentycrm',
    'a'.repeat(31),
  ])('reads no username from %o', (value) => {
    expect(getInstagramUsername(value)).toBeUndefined();
  });
});
