import { buildHtmlModeEmailDocument } from 'twenty-shared/utils';

import { EmailDocumentResolver } from 'src/engine/core-modules/email/resolvers/email-document.resolver';
import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';

const resolver = new EmailDocumentResolver();

describe('EmailDocumentResolver.compileEmailDocumentHtml', () => {
  beforeAll(() => {
    jest.useRealTimers();
  });

  it('compiles a rich document and keeps its variables as written', async () => {
    const body = JSON.stringify({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Hi ' },
            {
              type: 'variableTag',
              attrs: { variable: '{{contact.firstName|there}}' },
            },
          ],
        },
        {
          type: 'button',
          attrs: { href: '{{trigger.url}}' },
          content: [{ type: 'text', text: 'Open' }],
        },
      ],
    });

    const { html } = await resolver.compileEmailDocumentHtml(body);

    expect(html).toMatch(/Hi\s+\{\{contact\.firstName\|there\}\}/);
    expect(html).toContain('href="{{trigger.url}}"');
    expect(html).toMatch(/^<!DOCTYPE html/i);
  });

  it('pretty-prints without changing the text', async () => {
    const { html } = await resolver.compileEmailDocumentHtml(
      JSON.stringify({
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              { type: 'text', text: 'Hi there' },
              { type: 'text', text: ',' },
              { type: 'text', marks: [{ type: 'bold' }], text: ' Tim' },
            ],
          },
        ],
      }),
    );

    expect(html.split('\n').length).toBeGreaterThan(10);
    expect(html).toContain('Hi there,<strong> Tim</strong>');
    expect(html).not.toContain('<!--');
  });

  it('returns the HTML of an HTML mode document', async () => {
    const { html } = await resolver.compileEmailDocumentHtml(
      JSON.stringify(buildHtmlModeEmailDocument('<p>Designed</p>')),
    );

    expect(html).toContain('<p>Designed</p>');
  });

  it('rejects a body that is not an email document', async () => {
    await expect(
      resolver.compileEmailDocumentHtml(
        JSON.stringify({ type: 'doc', content: [{ type: 'table' }] }),
      ),
    ).rejects.toBeInstanceOf(UserInputError);
  });
});
