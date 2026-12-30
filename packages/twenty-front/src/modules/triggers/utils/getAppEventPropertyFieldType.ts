import { type InputJsonSchema } from 'twenty-shared/logic-function';
import { FieldMetadataType } from 'twenty-shared/types';

export const getAppEventPropertyFieldType = ({
  type,
}: Pick<InputJsonSchema, 'type'>): FieldMetadataType => {
  switch (type) {
    case 'number':
    case 'integer':
      return FieldMetadataType.NUMBER;
    case 'boolean':
      return FieldMetadataType.BOOLEAN;
    case 'array':
    case 'records':
      return FieldMetadataType.ARRAY;
    case 'object':
    case 'record':
      return FieldMetadataType.RAW_JSON;
    default:
      return FieldMetadataType.TEXT;
  }
};
