import { generateFakeValue } from '@/workflow/workflow-variables/utils/generate/generateFakeValue';
import { isString } from '@sniptt/guards';
import { isBaseOutputSchemaV2 } from 'twenty-shared/workflow';

export const getAppEventTestPayload = (
  outputSchema: unknown,
): Record<string, unknown> => {
  const { type, properties } = isBaseOutputSchemaV2(outputSchema)
    ? outputSchema
    : {};

  return {
    id: 'test-occurrence',
    type: isString(type?.value) ? type.value : null,
    occurredAt: new Date().toISOString(),
    properties:
      properties?.isLeaf === false
        ? Object.fromEntries(
            Object.entries(properties.value).map(([propertyName, node]) => [
              propertyName,
              node.isLeaf ? generateFakeValue(node.type) : null,
            ]),
          )
        : {},
  };
};
