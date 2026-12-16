import { type EmailDocument } from 'twenty-shared/utils';

import { compileOutboundEmailContent } from 'src/engine/core-modules/email/utils/compile-outbound-email-content.util';
import { buildEmailDocument } from 'test/integration/utils/build-email-document.util';

const compileDocument = async (document: EmailDocument): Promise<string> =>
  (await compileOutboundEmailContent({ document })).html;

describe('compileOutboundEmailContent', () => {
  beforeAll(() => {
    jest.useRealTimers();
  });
  it('should render an email section with its inline styles', async () => {
    const html = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'section',
          attrs: { style: { backgroundColor: '#f4f4f5', padding: '24px' } },
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Inside the section' }],
            },
          ],
        },
      ],
    });

    expect(html).toContain('Inside the section');
    expect(html).toContain('background-color:#f4f4f5');
    expect(html).toContain('padding:24px');
  });

  it('should preserve the rendered email document preamble', async () => {
    const html = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Standards mode' }],
        },
      ],
    });

    expect(
      html.startsWith(
        '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN"',
      ),
    ).toBe(true);
    expect(html).toContain(
      '<meta content="text/html; charset=UTF-8" http-equiv="Content-Type">',
    );
    expect(html).toContain(
      '<meta name="x-apple-disable-message-reformatting">',
    );
  });

  it('should render columns as a table row with one cell per column', async () => {
    const html = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'columns',
          attrs: { style: {} },
          content: [
            {
              type: 'column',
              attrs: { style: {} },
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: 'Left cell' }],
                },
              ],
            },
            {
              type: 'column',
              attrs: { style: {} },
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: 'Right cell' }],
                },
              ],
            },
          ],
        },
      ],
    });

    expect(html).toContain('Left cell');
    expect(html).toContain('Right cell');
    expect(html).toContain('width:50%');
  });

  it('should render a table with header and body cells', async () => {
    const cell = (type: 'tableHeader' | 'tableCell', text: string) => ({
      type,
      content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
    });

    const html = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'table',
          content: [
            {
              type: 'tableRow',
              content: [
                cell('tableHeader', 'Plan'),
                cell('tableHeader', 'Price'),
              ],
            },
            {
              type: 'tableRow',
              content: [
                cell('tableCell', 'Pro'),
                { ...cell('tableCell', '$90'), attrs: { colspan: 2 } },
              ],
            },
          ],
        },
      ],
    });

    expect(html).toMatch(/<th[^>]*>.*Plan.*<\/th>/s);
    expect(html).toMatch(/<td[^>]*>.*Pro.*<\/td>/s);
    expect(html).toMatch(/colspan="2"/i);
    expect(html).toContain('border:1px solid #E5E5E5');
  });

  it('should render a checklist with the state of each item', async () => {
    const item = (checked: boolean, text: string) => ({
      type: 'taskItem',
      attrs: { checked },
      content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
    });

    const { html, plainText } = await compileOutboundEmailContent({
      document: {
        type: 'doc',
        content: [
          {
            type: 'taskList',
            content: [item(true, 'Kickoff'), item(false, 'Import contacts')],
          },
        ],
      },
    });

    expect(html).toMatch(/☑.*Kickoff/s);
    expect(html).toMatch(/☐.*Import contacts/s);
    expect(plainText).toContain('Kickoff');
    expect(plainText).toContain('Import contacts');
  });

  it('should render a button as a styled link', async () => {
    const html = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'button',
          attrs: {
            href: 'https://twenty.com',
            style: { backgroundColor: '#1961ed', color: '#ffffff' },
          },
          content: [{ type: 'text', text: 'Visit Twenty' }],
        },
      ],
    });

    expect(html).toContain('Visit Twenty');
    expect(html).toContain('https://twenty.com');
    expect(html).toContain('background-color:#1961ed');
  });

  it('should render a divider as an hr with its styles', async () => {
    const html = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'divider',
          attrs: { style: { borderTop: '2px dashed #ff0000' } },
        },
      ],
    });

    expect(html).toContain('<hr');
    expect(html).toContain('2px dashed #ff0000');
  });

  it('should render a blockquote with a neutral left border', async () => {
    const html = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'blockquote',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Quoted text' }],
            },
          ],
        },
      ],
    });

    expect(html).toContain('<blockquote');
    expect(html).toContain('border-left:2px solid #999999');
    expect(html).toContain('Quoted text');
  });

  it('should keep list item text in the text color with neutral markers', async () => {
    const html = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: 'First item' }],
                },
              ],
            },
          ],
        },
      ],
    });

    expect(html).toMatch(/<li style="[^"]*color:#999999/);
    expect(html).toContain('<div style="color:#333333">First item</div>');
  });

  it('should keep paragraph alignment inside list items', async () => {
    const html = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  attrs: { style: { textAlign: 'center' } },
                  content: [{ type: 'text', text: 'Centered item' }],
                },
              ],
            },
          ],
        },
      ],
    });

    expect(html).toContain(
      '<div style="color:#333333;text-align:center">Centered item</div>',
    );
  });

  it('should apply text block styles to headings and paragraphs', async () => {
    const html = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 2, style: { color: '#0000ff', fontSize: '40px' } },
          content: [{ type: 'text', text: 'Styled heading' }],
        },
        {
          type: 'paragraph',
          attrs: { style: { textAlign: 'center', letterSpacing: '2px' } },
          content: [{ type: 'text', text: 'Styled paragraph' }],
        },
      ],
    });

    expect(html).toContain('color:#0000ff');
    expect(html).toContain('font-size:40px');
    expect(html).not.toContain('font-size:20px');
    expect(html).toContain('text-align:center');
    expect(html).toContain('letter-spacing:2px');
  });

  it('should wrap themed documents in a styled page and centered container', async () => {
    const html = await compileDocument({
      type: 'doc',
      attrs: {
        canvasTheme: {
          pageBackground: '#f4f4f5',
          bodyBackground: '#ffffff',
          textColor: '#18181b',
          width: '600px',
          padding: '24px',
          cornerRadius: '8px',
          border: 'none',
        },
      },
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Themed content' }],
        },
      ],
    });

    expect(html).toContain('Themed content');
    expect(html).toContain('background-color:#f4f4f5');
    expect(html).toContain('background-color:#ffffff');
    expect(html).toContain('max-width:600px');
  });

  it('should keep the bare body for documents without a theme', async () => {
    const html = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Workflow email' }],
        },
      ],
    });

    expect(html).toContain('Workflow email');
    expect(html).not.toContain('max-width:600px');
  });

  it('should embed safe raw HTML blocks', async () => {
    const html = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'html',
          attrs: {
            html: '<table role="presentation"><tr><td>custom cell</td></tr></table>',
          },
        },
      ],
    });

    expect(html).toContain('custom cell');
    expect(html).toContain('<table role="presentation">');
  });

  it('should wrap linked images in an anchor', async () => {
    const html = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'image',
          attrs: {
            src: 'https://example.com/banner.png',
            alt: 'Banner',
            href: 'https://example.com/landing',
          },
        },
      ],
    });

    expect(html).toContain('https://example.com/banner.png');
    expect(html).toContain('href="https://example.com/landing"');
    expect(html).toContain('alt="Banner"');
  });

  it('should sanitize structured and legacy HTML with the same policy', async () => {
    const structured = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'html',
          attrs: {
            html: '<a href="javascript:alert(1)" onclick="alert(1)">Open</a><script>alert(1)</script>',
          },
        },
      ],
    });
    const standalone = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'htmlDocument',
          attrs: {
            html: '<a href="javascript:alert(1)" onclick="alert(1)">Open</a><script>alert(1)</script>',
          },
        },
      ],
    });

    for (const html of [structured, standalone]) {
      expect(html).toContain('Open');
      expect(html).not.toContain('javascript:');
      expect(html).not.toContain('onclick');
      expect(html).not.toContain('<script');
    }
  });

  it('should send a standalone HTML document verbatim, without the email shell', async () => {
    await expect(
      compileOutboundEmailContent({
        document: {
          type: 'doc',
          content: [
            {
              type: 'htmlDocument',
              attrs: { html: '<p>Hello <strong>Ada</strong></p>' },
            },
          ],
        },
      }),
    ).resolves.toEqual({
      html: '<p>Hello <strong>Ada</strong></p>',
      plainText: 'Hello Ada',
    });
  });

  it('should render an HTML document block mixed with other blocks inside the email shell', async () => {
    const html = await compileDocument({
      type: 'doc',
      content: [
        {
          type: 'htmlDocument',
          attrs: { html: '<p>From HTML</p>' },
        },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'From text' }],
        },
      ],
    });

    expect(html.startsWith('<!DOCTYPE html')).toBe(true);
    expect(html).toContain('<p>From HTML</p>');
    expect(html).toContain('From text');
  });

  it('should keep the line breaks of a plain-text document in both parts', async () => {
    const { html, plainText } = await compileOutboundEmailContent({
      document: buildEmailDocument('Dear Nick,\n\nThanks,\nJane'),
    });

    expect(html).toContain('Dear Nick,<br><br>Thanks,<br>Jane');
    expect(plainText).toBe('Dear Nick,\n\nThanks,\nJane');
  });

  it('should compile a document with no content', async () => {
    const html = await compileDocument({ type: 'doc', content: [] });

    expect(html).toContain('</html>');
  });

  describe('unsafe URL schemes', () => {
    it('should drop javascript: hrefs from buttons, links and images', async () => {
      const html = await compileDocument({
        type: 'doc',
        content: [
          {
            type: 'button',
            attrs: { href: 'javascript:alert(1)', style: {} },
            content: [{ type: 'text', text: 'Click' }],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'link',
                marks: [
                  { type: 'link', attrs: { href: ' javascript:alert(1)' } },
                ],
              },
            ],
          },
          {
            type: 'image',
            attrs: { src: 'javascript:alert(1)', href: 'data:text/html,x' },
          },
        ],
      });

      expect(html).not.toContain('javascript:');
      expect(html).not.toContain('data:text/html');
    });

    it('should keep http, mailto and variable-bearing URLs', async () => {
      const html = await compileDocument({
        type: 'doc',
        content: [
          {
            type: 'button',
            attrs: { href: 'https://hello/{{personId}}', style: {} },
            content: [{ type: 'text', text: 'Go' }],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'mail',
                marks: [{ type: 'link', attrs: { href: 'mailto:a@b.c' } }],
              },
            ],
          },
        ],
      });

      expect(html).toContain('https://hello/{{personId}}');
      expect(html).toContain('mailto:a@b.c');
    });
  });
});
