import { isNull } from '@sniptt/guards';
import { QUOTED_STRING_REGEX } from 'twenty-shared/constants';
import { normalizeEmoji } from 'twenty-shared/glyph';
import { isDefined } from 'twenty-shared/utils';

export const normalizeAvatarEmojiDefaultValue = (
  emojiDefaultValue: string | null,
): string | null => {
  if (isNull(emojiDefaultValue)) {
    return null;
  }

  const emoji = emojiDefaultValue.replace(QUOTED_STRING_REGEX, '$1');
  const normalizedEmoji = normalizeEmoji(emoji);

  if (!isDefined(normalizedEmoji)) {
    return emojiDefaultValue;
  }

  return emojiDefaultValue.replace(emoji, normalizedEmoji);
};
