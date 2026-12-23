import { isIconName, normalizeEmoji } from 'twenty-shared/glyph';
import { type AvatarMetadata } from 'twenty-shared/types';
import { isDefined, isTagColor } from 'twenty-shared/utils';

import { normalizeIconName } from 'src/engine/core-modules/tool-provider/utils/normalize-icon-name.util';

export const buildGeneratedInboxThreadAvatar = ({
  glyph,
  color,
}: {
  glyph: string;
  color: string;
}): AvatarMetadata | null => {
  const tagColor = color.trim().toLowerCase();

  if (!isTagColor(tagColor)) {
    return null;
  }

  const avatarWithoutGlyph = {
    iconName: null,
    emoji: null,
    files: null,
    iconColor: tagColor,
    backgroundColor: tagColor,
  };
  const emoji = normalizeEmoji(glyph.trim());

  if (isDefined(emoji)) {
    return { ...avatarWithoutGlyph, emoji };
  }

  const iconName = normalizeIconName(glyph);

  if (!isDefined(iconName) || !isIconName(iconName)) {
    return null;
  }

  return { ...avatarWithoutGlyph, iconName };
};
