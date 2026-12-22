import { type FieldAvatarValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { avatarFieldValueSchema } from '@/object-record/record-field/ui/validation-schemas/avatarFieldValueSchema';

export const isFieldAvatarValue = (
  fieldValue: unknown,
): fieldValue is FieldAvatarValue =>
  avatarFieldValueSchema.safeParse(fieldValue).success;
