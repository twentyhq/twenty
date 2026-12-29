import { type FieldIconValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { iconFieldValueSchema } from '@/object-record/record-field/ui/validation-schemas/iconFieldValueSchema';

export const isFieldIconValue = (
  fieldValue: unknown,
): fieldValue is FieldIconValue =>
  iconFieldValueSchema.safeParse(fieldValue).success;
