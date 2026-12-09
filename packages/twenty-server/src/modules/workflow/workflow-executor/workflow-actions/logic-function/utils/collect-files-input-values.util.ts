import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { type InputSchemaProperty } from 'twenty-shared/workflow';

const collectFilesInputValuesFromValue = (
  property: InputSchemaProperty | undefined,
  value: unknown,
): unknown[] => {
  if (!isDefined(property)) {
    return [];
  }

  if (property.type === FieldMetadataType.FILES) {
    return [value];
  }

  if (isDefined(property.items) && Array.isArray(value)) {
    const itemProperty = property.items;

    return value.flatMap((item) =>
      collectFilesInputValuesFromValue(itemProperty, item),
    );
  }

  if (isDefined(property.properties) && isPlainObject(value)) {
    return collectFilesInputValues({
      properties: property.properties,
      input: value,
    });
  }

  return [];
};

export const collectFilesInputValues = ({
  properties,
  input,
}: {
  properties: Record<string, InputSchemaProperty>;
  input: Record<string, unknown>;
}): unknown[] =>
  Object.entries(input).flatMap(([inputKey, value]) =>
    collectFilesInputValuesFromValue(properties[inputKey], value),
  );
