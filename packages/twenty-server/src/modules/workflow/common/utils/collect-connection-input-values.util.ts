import { isPlainObject } from 'twenty-shared/utils';
import { type InputSchemaProperty } from 'twenty-shared/workflow';

const collectFromValue = ({
  value,
  property,
}: {
  value: unknown;
  property: InputSchemaProperty | undefined;
}): unknown[] => {
  if (property?.type === 'string' && property.format === 'connection') {
    return [value];
  }

  if (property?.type === 'object' && isPlainObject(value)) {
    return collectConnectionInputValues({
      input: value,
      properties: property.properties,
    });
  }

  if (property?.type === 'array' && Array.isArray(value)) {
    return value.flatMap((item) =>
      collectFromValue({ value: item, property: property.items }),
    );
  }

  return [];
};

export const collectConnectionInputValues = ({
  input,
  properties,
}: {
  input: Record<string, unknown>;
  properties: Record<string, InputSchemaProperty> | undefined;
}): unknown[] =>
  Object.entries(input).flatMap(([key, value]) =>
    collectFromValue({ value, property: properties?.[key] }),
  );
