import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { type InputSchemaProperty } from 'twenty-shared/workflow';

type MapFilesInput = (value: unknown) => unknown;

const mapFilesInputsInValue = ({
  property,
  value,
  mapFilesInput,
}: {
  property: InputSchemaProperty | undefined;
  value: unknown;
  mapFilesInput: MapFilesInput;
}): unknown => {
  if (!isDefined(property)) {
    return value;
  }

  if (property.type === FieldMetadataType.FILES) {
    return mapFilesInput(value);
  }

  if (isDefined(property.items) && Array.isArray(value)) {
    const itemProperty = property.items;

    return value.map((item) =>
      mapFilesInputsInValue({
        property: itemProperty,
        value: item,
        mapFilesInput,
      }),
    );
  }

  if (isDefined(property.properties) && isPlainObject(value)) {
    return mapFilesInputs({
      properties: property.properties,
      input: value,
      mapFilesInput,
    });
  }

  return value;
};

export const mapFilesInputs = ({
  properties,
  input,
  mapFilesInput,
}: {
  properties: Record<string, InputSchemaProperty>;
  input: Record<string, unknown>;
  mapFilesInput: MapFilesInput;
}): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(input).map(([inputKey, value]) => [
      inputKey,
      mapFilesInputsInValue({
        property: properties[inputKey],
        value,
        mapFilesInput,
      }),
    ]),
  );
