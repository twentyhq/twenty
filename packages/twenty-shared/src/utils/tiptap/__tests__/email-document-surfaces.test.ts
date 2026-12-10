import { z } from 'zod';

import {
  emailDocumentSchema,
  messageEmailDocumentSchema,
} from '../email-document-schema';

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

    it('should reject an HTML document next to other blocks', () => {
      const result = emailDocumentSchema.safeParse(
        documentWith(paragraph('Before'), htmlDocument),
      );

      expect(result.error?.issues).toEqual([
        expect.objectContaining({
          path: ['content', 1],
          message: expect.stringContaining('must be the only block'),
        }),
      ]);
    });

    it('should reject an HTML document nested in a section', () => {
      expect(
        emailDocumentSchema.safeParse(
          documentWith({ type: 'section', attrs: {}, content: [htmlDocument] }),
        ).success,
      ).toBe(false);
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
