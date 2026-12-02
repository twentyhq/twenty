import { describe, expect, it } from 'vitest';

import { parseConnectTarget } from '../parse-connect-target';

describe('parseConnectTarget', () => {
  it.each([
    ['api.example.com:443', { host: 'api.example.com', port: 443 }],
    ['[2001:db8::1]:443', { host: '[2001:db8::1]', port: 443 }],
  ])('parses %s', (target, expected) => {
    expect(parseConnectTarget(target)).toEqual(expected);
  });

  it.each([
    undefined,
    'api.example.com',
    ':443',
    'api.example.com:0',
    'api.example.com:70000',
    'api.example.com:https',
    '2001:db8::1:443',
  ])('refuses %s', (target) => {
    expect(parseConnectTarget(target)).toBeNull();
  });
});
