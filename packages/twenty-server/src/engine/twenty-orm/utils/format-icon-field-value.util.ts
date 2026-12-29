import { isNonEmptyString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

export const formatIconFieldValue = (value: unknown): unknown => {
  if (!isPlainObject(value)) {
    return value;
  }

  const hasImage = Array.isArray(value.files) && value.files.length > 0;

  if (
    !isNonEmptyString(value.iconName) &&
    !isNonEmptyString(value.emoji) &&
    !hasImage
  ) {
    return null;
  }

  return {
    iconName: value.iconName ?? null,
    iconColor: value.iconColor ?? null,
    emoji: value.emoji ?? null,
    backgroundColor: value.backgroundColor ?? null,
    files: hasImage ? value.files : null,
  };
};
