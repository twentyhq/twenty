import { isPlainObject } from 'twenty-shared/utils';
import { type InputSchemaProperty } from 'twenty-shared/workflow';

export const resolveLogicFunctionFilesInputs = async ({
  input,
  properties,
  resolveFiles,
}: {
  input: Record<string, unknown>;
  properties: Record<string, InputSchemaProperty> | undefined;
  resolveFiles: (files: unknown) => Promise<unknown>;
}): Promise<Record<string, unknown>> => {
  const resolvedEntries = await Promise.all(
    Object.entries(input).map(async ([key, value]) => {
      const property = properties?.[key];

      if (property?.type === 'files') {
        return [key, await resolveFiles(value)];
      }

      if (property?.type === 'object' && isPlainObject(value)) {
        return [
          key,
          await resolveLogicFunctionFilesInputs({
            input: value,
            properties: property.properties,
            resolveFiles,
          }),
        ];
      }

      return [key, value];
    }),
  );

  return Object.fromEntries(resolvedEntries);
};
