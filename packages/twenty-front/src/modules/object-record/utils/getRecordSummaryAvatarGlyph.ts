import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isTagColor } from 'twenty-shared/utils';

import { type RecordAvatarGlyph } from '@/object-record/types/RecordAvatarGlyph';
import { type RecordSummaryIcon } from '@/object-record/types/RecordSummaryIcon';

export const getRecordSummaryAvatarGlyph = (
  recordSummaryIcon: RecordSummaryIcon | null | undefined,
): RecordAvatarGlyph | undefined => {
  if (!isDefined(recordSummaryIcon)) {
    return undefined;
  }

  const { iconName, iconColor, emoji, backgroundColor } = recordSummaryIcon;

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
