const EMOJI_VARIATION_SELECTOR_REGEX = /\uFE0F/g;

export const removeEmojiVariationSelectors = (value: string): string =>
  value.replace(EMOJI_VARIATION_SELECTOR_REGEX, '');
