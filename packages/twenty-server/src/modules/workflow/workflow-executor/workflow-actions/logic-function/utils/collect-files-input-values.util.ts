import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { type InputSchemaProperty } from 'twenty-shared/workflow';

export const collectFilesInputValues = ({
  properties,
  input,
}: {
  properties: Record<string, InputSchemaProperty>;
  input: Record<string, unknown>;
}): unknown[] =>
  Object.entries(input).flatMap(([inputKey, value]) => {
    const property = properties[inputKey];

    if (property?.type === FieldMetadataType.FILES) {
      return [value];
    }

    return isDefined(property?.properties) && isPlainObject(value)
      ? collectFilesInputValues({
          properties: property.properties,
          input: value,
        })
      : [];
  });
