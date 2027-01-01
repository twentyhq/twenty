import { isDefined, isPlainObject } from 'twenty-shared/utils';

const sampleValueForType = (type: unknown): unknown => {
  switch (type) {
    case 'string':
      return '';
    case 'number':
    case 'integer':
      return 0;
    case 'boolean':
      return false;
    case 'array':
      return [];
    case 'object':
      return {};
    default:
      return null;
  }
};

export const buildToolPayloadFromSchema = (schema?: object): object => {
  if (!isPlainObject(schema) || !isPlainObject(schema.properties)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(schema.properties).map(([key, property]) => {
      if (!isPlainObject(property)) {
        return [key, null];
      }

      return [
        key,
        isDefined(property.default)
          ? property.default
          : sampleValueForType(property.type),
      ];
    }),
  );
};
