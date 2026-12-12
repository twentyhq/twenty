import { MAX_SEARCH_OUTPUT_CONTEXT_CHARS } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-search-output-context-chars.constant';
import { MAX_SEARCH_OUTPUT_MATCHES } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-search-output-matches.constant';
import { SEARCH_OUTPUT_MAX_MATCH_LENGTH } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/search-output-max-match-length.constant';
import { SEARCH_OUTPUT_TIMEOUT_MS } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/search-output-timeout-ms.constant';
import { searchOutput } from 'src/engine/core-modules/tool/tools/output-navigation-tool/utils/search-output.util';

const searchOutputToCompletion = (
  parameters: Parameters<typeof searchOutput>[0],
) => {
  const outcome = searchOutput(parameters);

  if (outcome.status !== 'completed') {
    throw new Error('Expected search to complete');
  }

  return outcome.result;
};

const multiLineContent = [
  'line 0 ok',
  'line 1 error: boom',
  'line 2 ok',
  'line 3 error: kaboom',
  'line 4 ok',
  'line 5 error: splat',
].join('\n');

describe('searchOutput', () => {
  it('returns each occurrence with a character window and offset', () => {
    const result = searchOutputToCompletion({
      content: multiLineContent,
      pattern: 'error',
      maxMatches: 10,
      offset: 0,
      contextChars: 5,
    });

    expect(result.totalMatches).toBe(3);
    expect(result.hasMore).toBe(false);
    expect(result.matches).toHaveLength(3);
    expect(result.matches[0].match).toBe('error');
    expect(result.matches[0].charOffset).toBe(
      multiLineContent.indexOf('error'),
    );
    expect(result.matches[0].context).toContain('error');
    expect(result.matches[0].context.endsWith('…')).toBe(true);
  });

  it('finds every occurrence on a single newline-free line', () => {
    const compact = '{"a":"error","b":"error","c":"error"}';

    const result = searchOutputToCompletion({
      content: compact,
      pattern: 'error',
      maxMatches: 10,
      offset: 0,
      contextChars: 0,
    });

    expect(result.totalMatches).toBe(3);
    expect(result.matches).toHaveLength(3);
    expect(result.matches.map((match) => match.charOffset)).toEqual([
      compact.indexOf('error'),
      compact.indexOf('error', compact.indexOf('error') + 1),
      compact.lastIndexOf('error'),
    ]);
  });

  it('caps results at maxMatches and reports hasMore', () => {
    const result = searchOutputToCompletion({
      content: multiLineContent,
      pattern: 'error',
      maxMatches: 2,
      offset: 0,
      contextChars: 0,
    });

    expect(result.totalMatches).toBe(3);
    expect(result.matches).toHaveLength(2);
    expect(result.hasMore).toBe(true);
  });

  it('caps an oversized maxMatches to the maximum', () => {
    const totalMatches = MAX_SEARCH_OUTPUT_MATCHES + 50;

    const result = searchOutputToCompletion({
      content: 'needle '.repeat(totalMatches),
      pattern: 'needle',
      maxMatches: MAX_SEARCH_OUTPUT_MATCHES + 400,
      offset: 0,
      contextChars: 0,
    });

    expect(result.totalMatches).toBe(totalMatches);
    expect(result.matches).toHaveLength(MAX_SEARCH_OUTPUT_MATCHES);
    expect(result.hasMore).toBe(true);
  });

  it('caps an oversized contextChars to the maximum', () => {
    const paddingLength = MAX_SEARCH_OUTPUT_CONTEXT_CHARS + 1000;

    const result = searchOutputToCompletion({
      content: `${'a'.repeat(paddingLength)}needle${'b'.repeat(paddingLength)}`,
      pattern: 'needle',
      maxMatches: 10,
      offset: 0,
      contextChars: MAX_SEARCH_OUTPUT_CONTEXT_CHARS + 3000,
    });

    expect(result.matches[0].context).toBe(
      `…${'a'.repeat(MAX_SEARCH_OUTPUT_CONTEXT_CHARS)}needle${'b'.repeat(MAX_SEARCH_OUTPUT_CONTEXT_CHARS)}…`,
    );
  });

  it('paginates with offset', () => {
    const result = searchOutputToCompletion({
      content: multiLineContent,
      pattern: 'error',
      maxMatches: 2,
      offset: 2,
      contextChars: 0,
    });

    expect(result.totalMatches).toBe(3);
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].charOffset).toBe(
      multiLineContent.lastIndexOf('error'),
    );
    expect(result.hasMore).toBe(false);
  });

  it('returns an empty result for zero matches', () => {
    const result = searchOutputToCompletion({
      content: multiLineContent,
      pattern: 'nonexistent',
      maxMatches: 10,
      offset: 0,
      contextChars: 2,
    });

    expect(result).toEqual({ matches: [], totalMatches: 0, hasMore: false });
  });

  it('supports regex patterns', () => {
    const result = searchOutputToCompletion({
      content: multiLineContent,
      pattern: 'splat|boom',
      maxMatches: 10,
      offset: 0,
      contextChars: 0,
    });

    expect(result.totalMatches).toBe(3);
  });

  it('terminates on a zero-width pattern instead of looping forever', () => {
    const result = searchOutputToCompletion({
      content: 'abc',
      pattern: 'x*',
      maxMatches: 10,
      offset: 0,
      contextChars: 0,
    });

    expect(result.totalMatches).toBeGreaterThan(0);
    expect(result.matches.every((match) => match.match === '')).toBe(true);
  });

  it('falls back to literal matching for invalid regex', () => {
    const result = searchOutputToCompletion({
      content: 'a (b c d e f',
      pattern: '(b',
      maxMatches: 10,
      offset: 0,
      contextChars: 0,
    });

    expect(result.totalMatches).toBe(1);
    expect(result.matches[0].match).toBe('(b');
  });

  it('truncates an overly long single match with a centered ellipsis', () => {
    const longMatch = 'z'.repeat(SEARCH_OUTPUT_MAX_MATCH_LENGTH + 200);

    const result = searchOutputToCompletion({
      content: longMatch,
      pattern: 'z+',
      maxMatches: 10,
      offset: 0,
      contextChars: 0,
    });

    expect(result.totalMatches).toBe(1);
    expect(result.matches[0].match).toContain('…');
    expect(result.matches[0].match.length).toBeLessThanOrEqual(
      SEARCH_OUTPUT_MAX_MATCH_LENGTH,
    );
  });

  it('throws for an empty pattern instead of matching everything', () => {
    expect(() =>
      searchOutput({
        content: multiLineContent,
        pattern: '',
        maxMatches: 10,
        offset: 0,
        contextChars: 0,
      }),
    ).toThrow('Search pattern must be a non-empty string.');
  });

  it('stops a catastrophic backtracking pattern within the timeout', () => {
    const startedAt = Date.now();

    const outcome = searchOutput({
      content: `${'a'.repeat(50)}b`,
      pattern: '(a+)+$',
      maxMatches: 10,
      offset: 0,
      contextChars: 0,
    });

    expect(outcome).toEqual({ status: 'timedOut' });
    expect(Date.now() - startedAt).toBeLessThan(
      SEARCH_OUTPUT_TIMEOUT_MS + 2000,
    );
  });
});
