import { isValidInboxMessageReactionEmoji } from '../is-valid-inbox-message-reaction-emoji.util';

describe('isValidInboxMessageReactionEmoji', () => {
  it.each(['👍', '❤️', '🎉', '👍🏽', '👨‍👩‍👧‍👦', '🏳️‍🌈', '🇫🇷', '1️⃣'])(
    'should accept "%s"',
    (emoji) => {
      expect(isValidInboxMessageReactionEmoji(emoji)).toBe(true);
    },
  );

  it.each([
    ['an empty string', ''],
    ['plain text', 'ok'],
    ['a digit', '1'],
    ['an emoji followed by a space', '👍 '],
    ['two emojis split by a newline', '👍\n🎉'],
    ['over 32 characters', '👍'.repeat(17)],
  ])('should reject %s', (_label, emoji) => {
    expect(isValidInboxMessageReactionEmoji(emoji)).toBe(false);
  });
});
