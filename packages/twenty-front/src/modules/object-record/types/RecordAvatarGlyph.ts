import { type FieldAvatarValue } from '@/object-record/record-field/ui/types/FieldMetadata';

export type RecordAvatarGlyph = Pick<
  FieldAvatarValue,
  'iconName' | 'iconColor' | 'emoji' | 'backgroundColor'
>;
