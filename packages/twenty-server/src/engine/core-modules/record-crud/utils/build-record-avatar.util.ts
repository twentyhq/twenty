import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type RecordAvatarGlyph } from 'src/engine/core-modules/record-crud/types/record-avatar-glyph.type';
import { type RecordAvatar } from 'src/engine/core-modules/record-crud/types/record-avatar.type';

export const buildRecordAvatar = ({
  url,
  avatarGlyph,
}: {
  url: string | null | undefined;
  avatarGlyph: RecordAvatarGlyph | null;
}): RecordAvatar | null => {
  if (isNonEmptyString(url)) {
    return {
      url,
      iconName: null,
      iconColor: null,
      emoji: null,
      backgroundColor: null,
    };
  }

  if (!isDefined(avatarGlyph)) {
    return null;
  }

  return { url: null, ...avatarGlyph };
};
