import { type InputJsonSchema } from 'twenty-shared/logic-function';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getAppEventPropertyFieldType } from '@/triggers/utils/getAppEventPropertyFieldType';

export const getEventPropertyFieldType = ({
  type,
  format,
  enum: allowedValues,
}: Pick<InputJsonSchema, 'type' | 'format' | 'enum'>) => {
  if (isDefined(allowedValues)) {
    return FieldMetadataType.SELECT;
  }

  if (!isDefined(type)) {
    return FieldMetadataType.RAW_JSON;
  }

  if (type === 'record') {
    return FieldMetadataType.UUID;
  }

  switch (format) {
    case 'date-time':
      return FieldMetadataType.DATE_TIME;
    case 'uuid':
    case 'connection':
      return FieldMetadataType.UUID;
    default:
      return getAppEventPropertyFieldType({ type });
  }
};
