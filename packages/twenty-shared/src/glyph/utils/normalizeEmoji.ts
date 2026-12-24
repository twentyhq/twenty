import { EMOJIS } from '@/glyph/constants/Emojis';
import { removeEmojiVariationSelectors } from '@/glyph/internal/removeEmojiVariationSelectors';

const EMOJI_BY_EMOJI_WITHOUT_VARIATION_SELECTORS: ReadonlyMap<string, string> =
  new Map(EMOJIS.map((emoji) => [removeEmojiVariationSelectors(emoji), emoji]));

export const normalizeEmoji = (value: string): string | undefined =>
  EMOJI_BY_EMOJI_WITHOUT_VARIATION_SELECTORS.get(
    removeEmojiVariationSelectors(value),
  );
