import {
  buildHtmlModeEmailDocument,
  type EmailDocument,
  type EmailDocumentNode,
} from 'twenty-shared/utils';

import { compileEmailDocumentHtmlTemplate } from 'src/engine/core-modules/email/utils/compile-email-document-html-template.util';

const paragraph = (...content: EmailDocumentNode[]): EmailDocumentNode => ({
  type: 'paragraph',
  content,
});

const documentWith = (...content: EmailDocumentNode[]): EmailDocument => ({
  type: 'doc',
  content,
});

describe('compileEmailDocumentHtmlTemplate', () => {
  beforeAll(() => {
    jest.useRealTimers();
  });

  it('keeps variables as written, quoted fallbacks included', async () => {
    const html = await compileEmailDocumentHtmlTemplate({
      shouldPrettify: false,
      document: documentWith(
        paragraph(
          { type: 'text', text: 'Hi ' },
          {
            type: 'variableTag',
            attrs: { variable: '{{firstName | default: "New York & co"}}' },
          },
        ),
        {
          type: 'button',
          attrs: { href: '{{city | default: "Paris"}}' },
          content: [{ type: 'text', text: 'Open {{trigger.url}}' }],
        },
      ),
    });

    expect(html).toMatch(/Hi\s+\{\{firstName \| default: "New York & co"\}\}/);
    expect(html).toContain('href="{{city | default: "Paris"}}"');
    expect(html).toContain('Open {{trigger.url}}');
    expect(html).toMatch(/^<!DOCTYPE html/i);
  });

  it('pretty-prints without changing the text', async () => {
    const html = await compileEmailDocumentHtmlTemplate({
      shouldPrettify: true,
      document: documentWith(
        paragraph(
          { type: 'text', text: 'Hi there' },
          { type: 'text', text: ',' },
          { type: 'text', marks: [{ type: 'bold' }], text: ' Tim' },
        ),
      ),
    });

    expect(html.split('\n').length).toBeGreaterThan(10);
    expect(html).toContain('Hi there,<strong> Tim</strong>');
    expect(html).not.toContain('<!--');
  });

  it('returns the HTML of an HTML mode document with its variables', async () => {
    const html = await compileEmailDocumentHtmlTemplate({
      shouldPrettify: false,
      document: buildHtmlModeEmailDocument(
        '<p>Designed for {{firstName | default: "you"}}</p>',
      ),
    });

    expect(html).toContain(
      '<p>Designed for {{firstName | default: "you"}}</p>',
    );
  });
});
