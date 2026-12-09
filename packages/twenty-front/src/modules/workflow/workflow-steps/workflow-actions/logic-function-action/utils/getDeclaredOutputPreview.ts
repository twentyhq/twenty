import { type BaseOutputSchemaV2 } from 'twenty-shared/workflow';
import { type JsonObject } from 'type-fest';

// Declared outputs carry no sample values, so each leaf shows its type instead
export const getDeclaredOutputPreview = (
  outputSchema: BaseOutputSchemaV2,
): JsonObject =>
  Object.fromEntries(
    Object.entries(outputSchema).map(([key, entry]) => [
      key,
      entry.isLeaf
        ? entry.type
        : getDeclaredOutputPreview(entry.value as BaseOutputSchemaV2),
    ]),
  );
