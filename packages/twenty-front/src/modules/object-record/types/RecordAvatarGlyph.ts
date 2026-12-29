import { type FieldIconValue } from '@/object-record/record-field/ui/types/FieldMetadata';

export type RecordAvatarGlyph = Pick<
  FieldIconValue,
  'iconName' | 'iconColor' | 'emoji' | 'backgroundColor'
>;
