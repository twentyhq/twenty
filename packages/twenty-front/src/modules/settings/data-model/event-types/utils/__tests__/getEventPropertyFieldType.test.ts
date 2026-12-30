import { type InputJsonSchema } from 'twenty-shared/logic-function';

import { getEventPropertyFieldType } from '@/settings/data-model/event-types/utils/getEventPropertyFieldType';
import { FieldMetadataType } from '~/generated-metadata/graphql';

describe('getEventPropertyFieldType', () => {
  it.each<[InputJsonSchema, FieldMetadataType]>([
    [{ type: 'string' }, FieldMetadataType.TEXT],
    [{ type: 'string', enum: ['a', 'b'] }, FieldMetadataType.SELECT],
    [{ type: 'string', format: 'date-time' }, FieldMetadataType.DATE_TIME],
    [{ type: 'string', format: 'uuid' }, FieldMetadataType.UUID],
    [{ type: 'integer' }, FieldMetadataType.NUMBER],
    [{ type: 'boolean' }, FieldMetadataType.BOOLEAN],
    [{ type: 'record' }, FieldMetadataType.RAW_JSON],
    [{ type: 'array' }, FieldMetadataType.ARRAY],
    [{ label: 'Changes' }, FieldMetadataType.RAW_JSON],
  ])('should show %j as %s', (propertySchema, fieldType) => {
    expect(getEventPropertyFieldType(propertySchema)).toBe(fieldType);
  });
});
