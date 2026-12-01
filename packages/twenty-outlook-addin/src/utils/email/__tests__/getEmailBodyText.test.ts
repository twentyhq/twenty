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
    ).toBe('Hi Yasmin,\n\nCongratulations!\n\n• Lunch next week?\nMarie');
  });

  it('returns nothing for a value that is not an email body', () => {
    expect(getEmailBodyText('Hello')).toBeNull();
  });
});
