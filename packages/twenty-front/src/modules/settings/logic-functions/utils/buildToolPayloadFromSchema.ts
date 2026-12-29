import { isDefined } from 'twenty-shared/utils';

type ToolInputSchemaShape = {
  properties?: Record<string, { type?: string; default?: unknown }>;
};

const sampleValueForType = (type?: string): unknown => {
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
  const properties = (schema as ToolInputSchemaShape | undefined)?.properties;
  if (!isDefined(properties)) {
    return {};
  }
  const payload: Record<string, unknown> = {};
  for (const [key, prop] of Object.entries(properties)) {
    payload[key] = isDefined(prop.default)
      ? prop.default
      : sampleValueForType(prop.type);
  }
  return payload;
};
