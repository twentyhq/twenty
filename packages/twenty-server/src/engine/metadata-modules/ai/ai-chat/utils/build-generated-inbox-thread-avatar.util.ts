import { normalizeEmoji } from 'twenty-shared/glyph';
import { type AvatarMetadata } from 'twenty-shared/types';
import { isDefined, isTagColor } from 'twenty-shared/utils';

import { findIconNameByLooseName } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-icon-name-by-loose-name.util';

export const buildGeneratedInboxThreadAvatar = ({
  glyph,
  color,
}: {
  glyph: string;
  color: string;
}): AvatarMetadata | null => {
  const trimmedColor = color.trim().toLowerCase();

  if (!isTagColor(trimmedColor)) {
    return null;
  }

  const trimmedGlyph = glyph.trim();
  const emoji = normalizeEmoji(trimmedGlyph);
  const iconName = isDefined(emoji)
    ? undefined
    : findIconNameByLooseName(trimmedGlyph);

  if (!isDefined(emoji) && !isDefined(iconName)) {
    return null;
  }

  return {
    iconName: iconName ?? null,
    emoji: emoji ?? null,
    files: null,
    iconColor: trimmedColor,
    backgroundColor: trimmedColor,
  };
};
