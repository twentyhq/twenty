import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isTagColor } from 'twenty-shared/utils';

import { type RecordAvatarGlyph } from '@/object-record/types/RecordAvatarGlyph';
import { type RecordSummaryAvatar } from '@/object-record/types/RecordSummaryAvatar';

export const getRecordSummaryAvatarGlyph = (
  recordSummaryAvatar: RecordSummaryAvatar | null | undefined,
): RecordAvatarGlyph | undefined => {
  if (!isDefined(recordSummaryAvatar)) {
    return undefined;
  }

  const { iconName, iconColor, emoji, backgroundColor } = recordSummaryAvatar;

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
