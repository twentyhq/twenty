import { isNull, isString } from '@sniptt/guards';
import { type FieldMetadataDefaultValueAvatar } from 'twenty-shared/types';
import { isPlainObject } from 'twenty-shared/utils';

import { isNullEquivalentTextDefaultValue } from './is-null-equivalent-text-default-value.util';
import { normalizeAvatarEmojiDefaultValue } from './normalize-avatar-emoji-default-value.util';

const nullifyEmptyTextDefaultValue = (defaultValue: unknown): string | null =>
  isString(defaultValue) && !isNullEquivalentTextDefaultValue(defaultValue)
    ? defaultValue
    : null;

export const nullifyEmptyAvatarDefaultValue = (
  defaultValue: unknown,
): FieldMetadataDefaultValueAvatar | null => {
  if (!isPlainObject(defaultValue)) {
    return null;
  }

  const avatarDefaultValue = {
    iconName: nullifyEmptyTextDefaultValue(defaultValue.iconName),
    iconColor: nullifyEmptyTextDefaultValue(defaultValue.iconColor),
    emoji: normalizeAvatarEmojiDefaultValue(
      nullifyEmptyTextDefaultValue(defaultValue.emoji),
    ),
    backgroundColor: nullifyEmptyTextDefaultValue(defaultValue.backgroundColor),
  };

  if (Object.values(avatarDefaultValue).every(isNull)) {
    return null;
  }

  return avatarDefaultValue;
};
