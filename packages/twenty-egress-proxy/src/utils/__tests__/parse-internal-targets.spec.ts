import { describe, expect, it } from 'vitest';

import { parseInternalTargets } from '../parse-internal-targets';

describe('parseInternalTargets', () => {
  it.each([
    { input: '', expected: [] },
    { input: 'twenty-server:3000', expected: ['twenty-server:3000'] },
    {
      input: ' Twenty-Server.Internal.:3000 , 10.0.0.5:9000,',
      expected: ['twenty-server.internal:3000', '10.0.0.5:9000'],
    },
    { input: 'minio_storage:9000', expected: ['minio_storage:9000'] },
    { input: '[fd00::1]:3000', expected: ['fd00::1:3000'] },
    { input: '[FD00:0:0:0:0:0:0:1]:3000', expected: ['fd00::1:3000'] },
  ])('parses $input', ({ input, expected }) => {
    expect(parseInternalTargets(input)).toEqual(expected);
  });

  it.each([
    { input: 'twenty-server' },
    { input: 'twenty-server:0' },
    { input: 'twenty-server:70000' },
    { input: '*.internal:3000' },
    { input: 'http://twenty-server:3000' },
    { input: 'twenty server:3000' },
    { input: 'fd00::1:3000' },
  ])('refuses $input', ({ input }) => {
    expect(() => parseInternalTargets(input)).toThrow(
      'EGRESS_PROXY_INTERNAL_TARGETS',
    );
  });
});
