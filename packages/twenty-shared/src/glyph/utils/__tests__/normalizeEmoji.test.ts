import { normalizeEmoji } from '@/glyph';

describe('normalizeEmoji', () => {
  it.each([
    [
      'thumbs up without its variation selector',
      '\u{1F44D}',
      '\u{1F44D}\uFE0F',
    ],
    ['check mark without its variation selector', '\u2705', '\u2705\uFE0F'],
    ['sparkles without its variation selector', '\u2728', '\u2728\uFE0F'],
    ['red heart without its variation selector', '\u2764', '\u2764\uFE0F'],
    ['thumbs up in the listed spelling', '\u{1F44D}\uFE0F', '\u{1F44D}\uFE0F'],
    ['rocket with an extra variation selector', '\u{1F680}\uFE0F', '\u{1F680}'],
    [
      'a joined sequence missing one variation selector',
      '\u{1F441}\u200D\u{1F5E8}\uFE0F',
      '\u{1F441}\uFE0F\u200D\u{1F5E8}\uFE0F',
    ],
  ])('returns the listed spelling of %s', (_description, value, expected) => {
    expect(normalizeEmoji(value)).toBe(expected);
  });

  it.each([
    ['an empty string', ''],
    ['a lone variation selector', '\uFE0F'],
    ['a shortcode', ':rocket:'],
    ['plain text', 'rocket'],
    ['a red heart in text presentation', '\u2764\uFE0E'],
  ])('returns undefined for %s', (_description, value) => {
    expect(normalizeEmoji(value)).toBeUndefined();
  });
});
