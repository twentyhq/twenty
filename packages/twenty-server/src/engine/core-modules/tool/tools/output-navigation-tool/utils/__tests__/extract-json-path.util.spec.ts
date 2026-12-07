import { EXTRACT_JSON_PATHS_MAX_LISTED_KEYS_LENGTH } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/extract-json-paths-max-listed-keys-length.constant';
import {
  boundValue,
  extractJsonPath,
  JsonPathError,
  parseJsonPath,
} from 'src/engine/core-modules/tool/tools/output-navigation-tool/utils/extract-json-path.util';

describe('parseJsonPath', () => {
  it('returns no accessors for root', () => {
    expect(parseJsonPath('$')).toEqual([]);
    expect(parseJsonPath('')).toEqual([]);
  });

  it('parses dot notation', () => {
    expect(parseJsonPath('$.steps.error')).toEqual([
      { type: 'key', key: 'steps' },
      { type: 'key', key: 'error' },
    ]);
  });

  it('parses bracket keys with dashes', () => {
    expect(parseJsonPath('$.failedStepLogs["abc-123"]')).toEqual([
      { type: 'key', key: 'failedStepLogs' },
      { type: 'key', key: 'abc-123' },
    ]);
  });

  it('parses index and slice', () => {
    expect(parseJsonPath('$.entries[2]')).toEqual([
      { type: 'key', key: 'entries' },
      { type: 'index', index: 2 },
    ]);
    expect(parseJsonPath('$.entries[0:5]')).toEqual([
      { type: 'key', key: 'entries' },
      { type: 'slice', start: 0, end: 5 },
    ]);
    expect(parseJsonPath('$.entries[-5:]')).toEqual([
      { type: 'key', key: 'entries' },
      { type: 'slice', start: -5, end: undefined },
    ]);
  });

  it('parses wildcard', () => {
    expect(parseJsonPath('$.failedStepLogs[*].details')).toEqual([
      { type: 'key', key: 'failedStepLogs' },
      { type: 'wildcard' },
      { type: 'key', key: 'details' },
    ]);
  });

  it('throws when path does not start with $', () => {
    expect(() => parseJsonPath('steps.error')).toThrow(JsonPathError);
  });

  it('throws on unexpected token', () => {
    expect(() => parseJsonPath('$.steps#error')).toThrow(JsonPathError);
  });
});

describe('extractJsonPath', () => {
  const data = {
    id: 'run-1',
    status: 'FAILED',
    steps: [
      { id: 's1', status: 'SUCCESS' },
      { id: 's2', status: 'FAILED' },
    ],
    failedStepLogs: {
      s2: { entries: [1, 2, 3, 4, 5], details: { code: 'BOOM' } },
    },
  };

  it('extracts a nested key', () => {
    expect(
      extractJsonPath({ data, path: '$.status', maxItems: 20, maxDepth: 5 }),
    ).toBe('FAILED');
  });

  it('extracts via bracket key and array index', () => {
    expect(
      extractJsonPath({
        data,
        path: '$.steps[1].id',
        maxItems: 20,
        maxDepth: 5,
      }),
    ).toBe('s2');
  });

  it('extracts an array slice', () => {
    expect(
      extractJsonPath({
        data,
        path: '$.failedStepLogs["s2"].entries[0:2]',
        maxItems: 20,
        maxDepth: 5,
      }),
    ).toEqual([1, 2]);
  });

  it('extracts via wildcard over object values', () => {
    expect(
      extractJsonPath({
        data,
        path: '$.failedStepLogs[*].details',
        maxItems: 20,
        maxDepth: 5,
      }),
    ).toEqual([{ code: 'BOOM' }]);
  });

  it('skips wildcard children that do not match the rest of the path', () => {
    expect(
      extractJsonPath({
        data: {
          people: [
            { name: 'Ada', email: 'ada@example.com' },
            { name: 'Bob' },
            { name: 'Cy', email: 'cy@example.com' },
          ],
        },
        path: '$.people[*].email',
        maxItems: 20,
        maxDepth: 5,
      }),
    ).toEqual(['ada@example.com', 'cy@example.com']);

    expect(
      extractJsonPath({
        data: {
          failedStepLogs: {
            s1: { status: 'SKIPPED' },
            s2: { details: { code: 'BOOM' } },
          },
        },
        path: '$.failedStepLogs[*].details.code',
        maxItems: 20,
        maxDepth: 5,
      }),
    ).toEqual(['BOOM']);
  });

  it('returns an empty array for a wildcard over an empty array', () => {
    expect(
      extractJsonPath({
        data: { people: [] },
        path: '$.people[*].email',
        maxItems: 20,
        maxDepth: 5,
      }),
    ).toEqual([]);
  });

  it('throws when no wildcard child matches the rest of the path', () => {
    expect(() =>
      extractJsonPath({
        data,
        path: '$.steps[*].nope',
        maxItems: 20,
        maxDepth: 5,
      }),
    ).toThrow('Key "nope" not found');
  });

  it('throws on missing key', () => {
    expect(() =>
      extractJsonPath({ data, path: '$.nope', maxItems: 20, maxDepth: 5 }),
    ).toThrow(JsonPathError);
  });

  it('names the available keys when a key is not found', () => {
    expect(() =>
      extractJsonPath({
        data: { success: true, result: { records: [] } },
        path: '$.records',
        maxItems: 20,
        maxDepth: 5,
      }),
    ).toThrow('Key "records" not found. Available keys: success, result.');
  });

  it('stops naming available keys once the list would grow past the maximum length', () => {
    const keyLength = EXTRACT_JSON_PATHS_MAX_LISTED_KEYS_LENGTH / 2;
    const data = {
      [`a${'x'.repeat(keyLength)}`]: 1,
      [`b${'x'.repeat(keyLength)}`]: 2,
      [`c${'x'.repeat(keyLength)}`]: 3,
    };

    expect(() =>
      extractJsonPath({ data, path: '$.missing', maxItems: 20, maxDepth: 5 }),
    ).toThrow(`Available keys: a${'x'.repeat(keyLength)}, ... (2 more).`);
  });

  it('says so when the object has no keys', () => {
    expect(() =>
      extractJsonPath({
        data: { result: {} },
        path: '$.result.records',
        maxItems: 20,
        maxDepth: 5,
      }),
    ).toThrow('Key "records" not found. The object has no keys.');
  });

  it('throws on out-of-range index', () => {
    expect(() =>
      extractJsonPath({ data, path: '$.steps[9]', maxItems: 20, maxDepth: 5 }),
    ).toThrow(JsonPathError);
  });
});

describe('boundValue', () => {
  it('truncates arrays beyond maxItems with a marker', () => {
    const result = boundValue([1, 2, 3, 4, 5], 2, 5);

    expect(result).toEqual([1, 2, '... (3 more items)']);
  });

  it('replaces structures deeper than maxDepth with type markers', () => {
    const result = boundValue({ a: { b: { c: 1 } } }, 20, 2) as Record<
      string,
      unknown
    >;

    expect(result).toEqual({ a: { b: 'object' } });
  });

  it('marks deep arrays with their length', () => {
    const result = boundValue({ a: { b: [1, 2, 3] } }, 20, 2) as Record<
      string,
      unknown
    >;

    expect(result).toEqual({ a: { b: 'array[3]' } });
  });

  it('truncates long string leaves', () => {
    const longString = 'x'.repeat(2000);
    const result = boundValue(longString, 20, 5) as string;

    expect(result).toContain('truncated, 2000 chars total');
    expect(result.length).toBeLessThan(longString.length);
  });
});
