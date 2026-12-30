import { isDefined } from '../../utils/validation/isDefined';

type EmojibaseEmoji = {
  emoji: string;
  group?: number;
  skins?: { emoji: string }[];
};

// emojibase lists the 26 regional indicator letters without a group: they are flag halves, not emojis.
export const getEmojisFromEmojibaseData = (
  emojibaseEmojis: EmojibaseEmoji[],
): string[] =>
  emojibaseEmojis
    .filter(({ group }) => isDefined(group))
    .flatMap(({ emoji, skins = [] }) => [
      emoji,
      ...skins.map((skin) => skin.emoji),
    ]);
