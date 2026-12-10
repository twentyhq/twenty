import {
  type InputSchema,
  type InputSchemaProperty,
} from '@/workflow/types/InputSchema';
import { type BaseOutputSchemaV2 } from '@/workflow/workflow-schema/types/BaseOutputSchema';
import { isDefined } from '@/utils';
import { isObject } from '@sniptt/guards';

import { inputSchemaToOutputSchema } from '@/logic-function/input-schema-to-output-schema';

const buildSampleValue = (property: InputSchemaProperty): unknown => {
  switch (property.type) {
    case 'object':
      return Object.fromEntries(
        Object.entries(property.properties ?? {}).map(([key, child]) => [
          key,
          buildSampleValue(child),
        ]),
      );
    case 'array':
      return isDefined(property.items)
        ? [buildSampleValue(property.items)]
        : [];
    case 'number':
      return 0;
    case 'boolean':
      return false;
    case 'string':
      return '';
    default:
      return null;
  }
};

// Iterators infer item fields from an array's first element; a declaration only has items
const addArrayItemSamples = (
  outputSchema: BaseOutputSchemaV2,
  properties: Record<string, InputSchemaProperty>,
): BaseOutputSchemaV2 =>
  Object.fromEntries(
    Object.entries(outputSchema).map(([key, entry]) => {
      const property = properties[key];

      if (!entry.isLeaf) {
        return [
          key,
          {
            ...entry,
            value: addArrayItemSamples(
              entry.value,
              isObject(property?.properties) ? property.properties : {},
            ),
          },
        ];
      }

      return entry.type === 'array' && isDefined(property?.items)
        ? [key, { ...entry, value: [buildSampleValue(property.items)] }]
        : [key, entry];
    }),
  );

// Undefined when the declaration yields no fields, so callers fall back to expectedOutputSchema
export const getDeclaredOutputSchema = (
  declaredOutputSchema: InputSchema | null | undefined,
): BaseOutputSchemaV2 | undefined => {
  if (!isDefined(declaredOutputSchema)) {
    return undefined;
  }

  const outputSchema = inputSchemaToOutputSchema(declaredOutputSchema);

  if (Object.keys(outputSchema).length === 0) {
    return undefined;
  }

  return addArrayItemSamples(
    outputSchema,
    declaredOutputSchema[0]?.properties ?? {},
  );
};
