import { buildHtmlModeEmailDocument } from 'twenty-shared/utils';

import { getEmailBodyMode } from '@/activities/emails/editor/utils/getEmailBodyMode';

describe('getEmailBodyMode', () => {
  it('reads an HTML mode body', () => {
    expect(
      getEmailBodyMode(JSON.stringify(buildHtmlModeEmailDocument('<p>Hi</p>'))),
    ).toEqual({ type: 'html', html: '<p>Hi</p>' });
  });

  it.each([
    ['an empty body', ''],
    ['a missing body', null],
    ['legacy text', 'Hello there'],
    [
      'a rich document',
      JSON.stringify({ type: 'doc', content: [{ type: 'paragraph' }] }),
    ],
  ])('treats %s as rich', (_name, body) => {
    expect(getEmailBodyMode(body)).toEqual({ type: 'rich' });
  });
});
