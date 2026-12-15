import { isPlainObject } from 'twenty-shared/utils';
import { type InputSchemaProperty } from 'twenty-shared/workflow';

type MapFiles = (files: unknown) => unknown;

const mapValue = ({
  value,
  property,
  mapFiles,
}: {
  value: unknown;
  property: InputSchemaProperty | undefined;
  mapFiles: MapFiles;
}): unknown => {
  if (property?.type === 'files') {
    return mapFiles(value);
  }

  if (property?.type === 'object' && isPlainObject(value)) {
    return mapLogicFunctionFilesInputs({
      input: value,
      properties: property.properties,
      mapFiles,
    });
  }

  if (property?.type === 'array' && Array.isArray(value)) {
    return value.map((item) =>
      mapValue({ value: item, property: property.items, mapFiles }),
    );
  }

  return value;
};

export const mapLogicFunctionFilesInputs = ({
  input,
  properties,
  mapFiles,
}: {
  input: Record<string, unknown>;
  properties: Record<string, InputSchemaProperty> | undefined;
  mapFiles: MapFiles;
}): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(input).map(([key, value]) => [
      key,
      mapValue({ value, property: properties?.[key], mapFiles }),
    ]),
  );
