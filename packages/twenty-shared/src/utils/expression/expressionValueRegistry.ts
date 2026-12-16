import { type FieldMetadataType } from '@/types/FieldMetadataType';

export const expressionNullPlaceholders = new WeakSet<object>();

export const expressionCompositeFieldTypeByValue = new WeakMap<
  object,
  FieldMetadataType
>();
