import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isTagColor } from 'twenty-shared/utils';

import { type RecordAvatarGlyph } from '@/object-record/types/RecordAvatarGlyph';
import { type RecordSummaryAvatarGlyph } from '@/object-record/types/RecordSummaryAvatarGlyph';

export const getRecordSummaryAvatarGlyph = (
  recordSummaryAvatarGlyph: RecordSummaryAvatarGlyph | null | undefined,
): RecordAvatarGlyph | undefined => {
  if (!isDefined(recordSummaryAvatarGlyph)) {
    return undefined;
  }

  const { iconName, iconColor, emoji, backgroundColor } =
    recordSummaryAvatarGlyph;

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
