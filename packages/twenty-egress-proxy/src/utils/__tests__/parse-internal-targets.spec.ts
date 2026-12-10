import { describe, expect, it } from 'vitest';

import { parseInternalTargets } from '../parse-internal-targets';

describe('parseInternalTargets', () => {
  it.each([
    ['', []],
    ['twenty-server:3000', ['twenty-server:3000']],
    [
      ' Twenty-Server.Internal.:3000 , 10.0.0.5:9000,',
      ['twenty-server.internal:3000', '10.0.0.5:9000'],
    ],
    ['minio_storage:9000', ['minio_storage:9000']],
    ['[fd00::1]:3000', ['fd00::1:3000']],
  ])('parses %j', (value, expected) => {
    expect(parseInternalTargets(value)).toEqual(expected);
  });

  it.each([
    'twenty-server',
    'twenty-server:0',
    'twenty-server:70000',
    '*.internal:3000',
    'http://twenty-server:3000',
    'twenty server:3000',
    'fd00::1:3000',
  ])('refuses %j', (value) => {
    expect(() => parseInternalTargets(value)).toThrow(
      'EGRESS_PROXY_INTERNAL_TARGETS',
    );
  });
});
