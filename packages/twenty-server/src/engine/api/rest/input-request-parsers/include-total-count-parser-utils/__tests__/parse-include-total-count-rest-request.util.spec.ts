import { parseIncludeTotalCountRestRequest } from 'src/engine/api/rest/input-request-parsers/include-total-count-parser-utils/parse-include-total-count-rest-request.util';

describe('parseIncludeTotalCountRestRequest', () => {
  it.each([
    { query: {}, expected: true },
    { query: { include_total_count: 'true' }, expected: true },
    { query: { include_total_count: 'false' }, expected: false },
    { query: { include_total_count: '0' }, expected: true },
    { query: { include_total_count: ['false', 'true'] }, expected: true },
  ])('returns $expected for $query', ({ query, expected }) => {
    expect(parseIncludeTotalCountRestRequest({ query })).toBe(expected);
  });
});
