import { isNonEmptyString } from '@sniptt/guards';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type AvatarFieldInputKind } from '@/object-record/record-field/ui/meta-types/input/types/AvatarFieldInputKind';
import { type FieldAvatarValue } from '@/object-record/record-field/ui/types/FieldMetadata';

export const getAvatarFieldInputInitialKind = ({
  emoji,
  files,
}: Pick<FieldAvatarValue, 'emoji' | 'files'>): AvatarFieldInputKind => {
  if (isNonEmptyArray(files)) {
    return 'image';
  }

  if (isNonEmptyString(emoji)) {
    return 'emoji';
  }

  return 'icon';
};
