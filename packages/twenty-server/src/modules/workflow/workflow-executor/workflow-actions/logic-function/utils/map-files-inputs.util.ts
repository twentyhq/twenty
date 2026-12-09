import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { type InputSchemaProperty } from 'twenty-shared/workflow';

export const mapFilesInputs = ({
  properties,
  input,
  mapFilesInput,
}: {
  properties: Record<string, InputSchemaProperty>;
  input: Record<string, unknown>;
  mapFilesInput: (value: unknown) => unknown;
}): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(input).map(([inputKey, value]) => {
      const property = properties[inputKey];

      if (property?.type === FieldMetadataType.FILES) {
        return [inputKey, mapFilesInput(value)];
      }

      return [
        inputKey,
        isDefined(property?.properties) && isPlainObject(value)
          ? mapFilesInputs({
              properties: property.properties,
              input: value,
              mapFilesInput,
            })
          : value,
      ];
    }),
  );
