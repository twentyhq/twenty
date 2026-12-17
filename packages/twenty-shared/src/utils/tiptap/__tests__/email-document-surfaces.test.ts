import { z } from 'zod';

import { emailDocumentSchema } from '../email-document-schema';
import { messageEmailDocumentSchema } from '../message-email-document-schema';

const paragraph = (text: string) => ({
  type: 'paragraph',
  content: [{ type: 'text', text }],
});

const htmlDocument = { type: 'htmlDocument', attrs: { html: '<p>Hi</p>' } };

const documentWith = (...content: unknown[]) => ({ type: 'doc', content });

describe('email document surfaces', () => {
  describe('message', () => {
    it('should accept prose blocks', () => {
      const result = messageEmailDocumentSchema.safeParse(
        documentWith(
          { type: 'heading', attrs: { level: 2 }, content: [] },
          paragraph('Hi Silvia,'),
          {
            type: 'bulletList',
            content: [{ type: 'listItem', content: [paragraph('One')] }],
          },
          { type: 'blockquote', content: [paragraph('Quoted')] },
          { type: 'image', attrs: { src: 'https://example.com/a.png' } },
        ),
      );

      expect(result.success).toBe(true);
    });

    it('should accept a table and a checklist', () => {
      const result = messageEmailDocumentSchema.safeParse(
        documentWith(
          {
            type: 'table',
            content: [
              {
                type: 'tableRow',
                content: [
                  { type: 'tableHeader', content: [paragraph('Plan')] },
                  { type: 'tableHeader', content: [paragraph('Price')] },
                ],
              },
              {
                type: 'tableRow',
                content: [
                  { type: 'tableCell', content: [paragraph('Pro')] },
                  {
                    type: 'tableCell',
                    attrs: { colspan: 1, rowspan: 1, colwidth: null },
                    content: [paragraph('$90')],
                  },
                ],
              },
            ],
          },
          {
            type: 'taskList',
            content: [
              {
                type: 'taskItem',
                attrs: { checked: true },
                content: [paragraph('Kickoff')],
              },
              {
                type: 'taskItem',
                attrs: { checked: false },
                content: [paragraph('Import contacts')],
              },
            ],
          },
        ),
      );

      expect(result.success).toBe(true);
    });

    it.each([
      ['an empty table', { type: 'table', content: [] }],
      [
        'a checklist item without its state',
        {
          type: 'taskList',
          content: [{ type: 'taskItem', content: [paragraph('A')] }],
        },
      ],
      [
        'a designed block in a table cell',
        {
          type: 'table',
          content: [
            {
              type: 'tableRow',
              content: [
                {
                  type: 'tableCell',
                  content: [{ type: 'html', attrs: { html: '<b>x</b>' } }],
                },
              ],
            },
          ],
        },
      ],
    ])('should reject %s', (_name, block) => {
      expect(
        messageEmailDocumentSchema.safeParse(documentWith(block)).success,
      ).toBe(false);
    });

    it.each([
      ['section', { type: 'section', attrs: {}, content: [paragraph('A')] }],
      ['button', { type: 'button', attrs: { href: null, style: {} } }],
      ['divider', { type: 'divider', attrs: { style: {} } }],
      ['html', { type: 'html', attrs: { html: '<p>A</p>' } }],
      ['htmlDocument', htmlDocument],
    ])('should reject a %s block', (_name, block) => {
      expect(
        messageEmailDocumentSchema.safeParse(documentWith(block)).success,
      ).toBe(false);
    });

    it('should reject a designed block nested in a list item', () => {
      const result = messageEmailDocumentSchema.safeParse(
        documentWith({
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [{ type: 'html', attrs: { html: '<b>x</b>' } }],
            },
          ],
        }),
      );

      expect(result.success).toBe(false);
    });
  });

  describe('designed', () => {
    it('should accept an HTML mode document', () => {
      expect(
        emailDocumentSchema.safeParse(documentWith(htmlDocument)).success,
      ).toBe(true);
    });

    it.each([
      ['next to other blocks', documentWith(paragraph('Before'), htmlDocument)],
      [
        'nested in a section',
        documentWith({ type: 'section', attrs: {}, content: [htmlDocument] }),
      ],
    ])('should keep accepting an HTML document %s', (_name, document) => {
      expect(emailDocumentSchema.safeParse(document).success).toBe(true);
    });

    it('should accept an html snippet among blocks', () => {
      expect(
        emailDocumentSchema.safeParse(
          documentWith(paragraph('Before'), {
            type: 'html',
            attrs: { html: '<p>Snippet</p>' },
          }),
        ).success,
      ).toBe(true);
    });
  });
});

describe('email document JSON Schema', () => {
  it.each([
    ['message', messageEmailDocumentSchema],
    ['designed', emailDocumentSchema],
  ])('should convert the %s schema for tool definitions', (_name, schema) => {
    expect(() => z.toJSONSchema(schema, { io: 'input' })).not.toThrow();
  });
});
