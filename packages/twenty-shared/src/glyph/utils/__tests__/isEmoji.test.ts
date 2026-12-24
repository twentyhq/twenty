import { isEmoji } from '@/glyph';

describe('isEmoji', () => {
  it.each([
    ['a single code point', '🚀'],
    ['a skin tone variant', '👍🏽'],
    ['a joined sequence', '👨‍👩‍👧‍👦'],
    ['a joined sequence with two skin tones', '🧑🏻‍🤝‍🧑🏿'],
    ['a flag', '🇫🇷'],
    ['a keycap', '1️⃣'],
    ['an emoji without its variation selector', '\u{1F44D}'],
  ])('accepts %s', (_description, value) => {
    expect(isEmoji(value)).toBe(true);
  });

  it.each([
    ['an empty string', ''],
    ['plain text', 'rocket'],
    ['two emojis', '🚀🚀'],
    ['an emoji with surrounding text', '🚀 launch'],
    ['a lone regional indicator letter', '🇫'],
  ])('rejects %s', (_description, value) => {
    expect(isEmoji(value)).toBe(false);
  });
});
