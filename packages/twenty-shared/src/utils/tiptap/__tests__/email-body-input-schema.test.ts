import { emailBodyInputSchema } from '../email-body-input-schema';

describe('emailBodyInputSchema', () => {
  it('rejects a bare string instead of guessing its format', () => {
    expect(emailBodyInputSchema.safeParse('<p>Hi</p>').success).toBe(false);
  });

  it('rejects an unknown format', () => {
    expect(
      emailBodyInputSchema.safeParse({ type: 'markdown', markdown: '# Hi' })
        .success,
    ).toBe(false);
  });

  it('rejects an html body', () => {
    expect(
      emailBodyInputSchema.safeParse({ type: 'html', html: '<p>Hi</p>' })
        .success,
    ).toBe(false);
  });

  it('rejects an HTML mode document', () => {
    expect(
      emailBodyInputSchema.safeParse({
        type: 'doc',
        content: [{ type: 'htmlDocument', attrs: { html: '<p>Hi</p>' } }],
      }).success,
    ).toBe(false);
  });

  it('accepts plain text and a message document', () => {
    expect(
      emailBodyInputSchema.safeParse({ type: 'text', text: 'Hi' }).success,
    ).toBe(true);
    expect(
      emailBodyInputSchema.safeParse({
        type: 'doc',
        content: [
          { type: 'paragraph', content: [{ type: 'text', text: 'Hi' }] },
        ],
      }).success,
    ).toBe(true);
  });
});
