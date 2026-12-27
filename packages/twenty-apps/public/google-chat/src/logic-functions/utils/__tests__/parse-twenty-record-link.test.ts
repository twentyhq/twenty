import { describe, expect, it } from 'vitest';

import { parseTwentyRecordLink } from 'src/logic-functions/utils/parse-twenty-record-link';

const RECORD_ID = '6f1c2a34-5b6d-4e7f-8a9b-0c1d2e3f4a5b';
const WORKSPACE_BASE_URLS = [
  'https://crm.acme.example',
  'https://acme.twenty.example',
];

const parse = (url: string) =>
  parseTwentyRecordLink({ workspaceBaseUrls: WORKSPACE_BASE_URLS, url });

describe('parsing a Twenty record link', () => {
  it('reads a record page of the workspace, on either of its hosts', () => {
    expect(
      parse(`https://ACME.twenty.example/object/person/${RECORD_ID}?tab=x`),
    ).toEqual({
      objectNameSingular: 'person',
      recordId: RECORD_ID,
      url: `https://acme.twenty.example/object/person/${RECORD_ID}`,
    });
    expect(
      parse(`https://crm.acme.example/object/company/${RECORD_ID}/`),
    ).toMatchObject({ objectNameSingular: 'company' });
  });

  it.each([
    [
      'another workspace',
      `https://globex.twenty.example/object/person/${RECORD_ID}`,
    ],
    [
      'a host that only starts like the workspace',
      `https://acme.twenty.example.evil.example/object/person/${RECORD_ID}`,
    ],
    ['another scheme', `http://acme.twenty.example/object/person/${RECORD_ID}`],
    [
      'an object that is not previewed',
      `https://acme.twenty.example/object/note/${RECORD_ID}`,
    ],
    [
      'a page that is not a record',
      'https://acme.twenty.example/objects/people',
    ],
    ['an id that is not a UUID', 'https://acme.twenty.example/object/person/1'],
    ['text that is not a URL', 'not a url'],
  ])('ignores a link to %s', (_case, url) => {
    expect(parse(url)).toBeUndefined();
  });
});
