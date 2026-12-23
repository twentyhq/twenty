import { isNonEmptyString } from '@sniptt/guards';
import { isTagColor } from 'twenty-shared/utils';

import { type RecordAvatarGlyph } from '@/object-record/types/RecordAvatarGlyph';
import { type RecordSummaryAvatarGlyphFields } from '@/object-record/types/RecordSummaryAvatarGlyphFields';

export const getRecordSummaryAvatarGlyph = ({
  iconName,
  iconColor,
  emoji,
  backgroundColor,
}: RecordSummaryAvatarGlyphFields): RecordAvatarGlyph | undefined => {
  if (!isNonEmptyString(iconName) && !isNonEmptyString(emoji)) {
    return undefined;
  }

  return {
    iconName: iconName ?? null,
    iconColor: isTagColor(iconColor) ? iconColor : null,
    emoji: emoji ?? null,
    backgroundColor: isTagColor(backgroundColor) ? backgroundColor : null,
  };
};
