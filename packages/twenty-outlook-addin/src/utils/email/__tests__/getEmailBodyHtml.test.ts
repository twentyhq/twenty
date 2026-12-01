import { describe, expect, it } from 'vitest';

import { getEmailBodyHtml } from '../getEmailBodyHtml';

describe('getEmailBodyHtml', () => {
  it('turns plain text into escaped paragraphs and line breaks', () => {
    expect(
      getEmailBodyHtml({ type: 'text', text: 'Hi <Ada>,\n\nThanks\nGrace' }),
    ).toBe('<p>Hi &lt;Ada&gt;,</p><p>Thanks<br>Grace</p>');
  });

  it('renders a rich-text document with its formatting and safe links', () => {
    expect(
      getEmailBodyHtml({
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: { level: 2 },
            content: [{ type: 'text', text: 'Next steps' }],
          },
          {
            type: 'paragraph',
            content: [
              { type: 'text', text: 'See ' },
              {
                type: 'text',
                text: 'the deck',
                marks: [
                  { type: 'bold' },
                  { type: 'link', attrs: { href: 'https://acme.com/deck' } },
                ],
              },
              {
                type: 'text',
                text: ' and this',
                marks: [
                  { type: 'link', attrs: { href: 'javascript:alert(1)' } },
                ],
              },
            ],
          },
          {
            type: 'bulletList',
            content: [
              {
                type: 'listItem',
                content: [
                  {
                    type: 'paragraph',
                    content: [{ type: 'text', text: 'Pricing' }],
                  },
                ],
              },
            ],
          },
          {
            type: 'image',
            attrs: { src: 'https://tracker.example/pixel.png' },
          },
          { type: 'paragraph' },
        ],
      }),
    ).toBe(
      '<h2>Next steps</h2><p>See <a href="https://acme.com/deck"><strong>the deck</strong></a> and this</p><ul><li><p>Pricing</p></li></ul><p><br></p>',
    );
  });

  it('keeps formatting from agent-written HTML but nothing that runs or loads', () => {
    expect(
      getEmailBodyHtml({
        type: 'html',
        html: '<p style="color:red" onclick="steal()">Hi <b>Ada</b><img src="https://tracker.example/x.png"></p><script>steal()</script><a href="javascript:steal()">link</a> <a href="https://acme.com/deck" target="_blank">deck</a>',
      }),
    ).toBe('<p>Hi <b>Ada</b></p>link <a href="https://acme.com/deck">deck</a>');
  });

  it('keeps unlisted blocks on their own lines', () => {
    expect(
      getEmailBodyHtml({
        type: 'html',
        html: '<div>Hello</div><div>World</div>',
      }),
    ).toBe('<p>Hello</p><p>World</p>');
  });

  it('reads Windows line endings like Unix ones', () => {
    expect(getEmailBodyHtml({ type: 'text', text: 'Hi,\r\n\r\nThanks' })).toBe(
      '<p>Hi,</p><p>Thanks</p>',
    );
  });

  it('keeps the text of a variable', () => {
    expect(
      getEmailBodyHtml({
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              { type: 'text', text: 'Hi ' },
              { type: 'variableTag', attrs: { variable: '{{firstName}}' } },
            ],
          },
        ],
      }),
    ).toBe('<p>Hi {{firstName}}</p>');
  });
});
