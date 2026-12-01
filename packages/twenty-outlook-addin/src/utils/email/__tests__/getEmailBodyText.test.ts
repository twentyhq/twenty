import { describe, expect, it } from 'vitest';

import { getEmailBodyText } from '../getEmailBodyText';

describe('getEmailBodyText', () => {
  it('reads a rich-text email the way it will be received', () => {
    expect(
      getEmailBodyText({
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              { type: 'text', text: 'Hi Yasmin,' },
              { type: 'hardBreak' },
              { type: 'hardBreak' },
              { type: 'text', text: 'Congratulations!' },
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
                    content: [{ type: 'text', text: 'Lunch next week?' }],
                  },
                ],
              },
            ],
          },
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'Marie' }],
          },
        ],
      }),
    ).toBe('Hi Yasmin,\n\nCongratulations!\n\n• Lunch next week?\n\nMarie');
  });

  it('numbers ordered lists, indents nested ones and shows link destinations', () => {
    expect(
      getEmailBodyText({
        type: 'html',
        html: '<ol><li>Pricing<ul><li>Seats</li></ul></li><li>Timeline</li></ol><p>See <a href="https://evil.example">acme.com</a></p>',
      }),
    ).toBe(
      '1. Pricing\n  • Seats\n2. Timeline\n\nSee acme.com (https://evil.example)',
    );
  });

  it('keeps list content placed outside items and stray items', () => {
    expect(
      getEmailBodyText({
        type: 'html',
        html: '<ul>Intro<li>Pricing</li><ul><li>Seats</li></ul></ul><li>Timeline</li><li>Budget</li>',
      }),
    ).toBe('Intro\n• Pricing\n  • Seats\n\n• Timeline\n• Budget');
  });

  it('reads an empty body as empty rather than as its stored shape', () => {
    expect(getEmailBodyText({ type: 'text', text: '' })).toBe('');
  });

  it('returns nothing for a value that is not an email body', () => {
    expect(getEmailBodyText('Hello')).toBeNull();
  });
});
