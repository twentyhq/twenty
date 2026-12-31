import { doNotTranslate } from 'twenty-shared/i18n';

import { type FieldAvatarValue } from '@/object-record/record-field/ui/types/FieldMetadata';

export const SETTINGS_ICON_FIELD_TYPE_EXAMPLE_VALUES: [
  FieldAvatarValue,
  FieldAvatarValue,
  FieldAvatarValue,
] = doNotTranslate([
  {
    iconName: 'IconRocket',
    iconColor: 'blue',
    emoji: null,
    backgroundColor: 'blue',
    files: null,
  },
  {
    iconName: null,
    iconColor: null,
    emoji: '🌱',
    backgroundColor: 'green',
    files: null,
  },
  {
    iconName: 'IconHeart',
    iconColor: 'red',
    emoji: null,
    backgroundColor: null,
    files: null,
  },
]);
