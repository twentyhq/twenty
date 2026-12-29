import { isNonEmptyString } from '@sniptt/guards';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type IconFieldInputKind } from '@/object-record/record-field/ui/meta-types/input/types/IconFieldInputKind';
import { type FieldIconValue } from '@/object-record/record-field/ui/types/FieldMetadata';

export const getIconFieldInputInitialKind = ({
  emoji,
  files,
}: Pick<FieldIconValue, 'emoji' | 'files'>): IconFieldInputKind => {
  if (isNonEmptyArray(files)) {
    return 'image';
  }

  if (isNonEmptyString(emoji)) {
    return 'emoji';
  }

  return 'icon';
};
