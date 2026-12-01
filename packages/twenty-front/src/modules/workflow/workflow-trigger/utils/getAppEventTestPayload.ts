import { generateFakeValue } from '@/workflow/workflow-variables/utils/generate/generateFakeValue';
import { isString } from '@sniptt/guards';
import {
  type BaseOutputSchemaV2,
  isBaseOutputSchemaV2,
} from 'twenty-shared/workflow';

const buildFakeProperties = (
  properties: BaseOutputSchemaV2[string] | undefined,
): Record<string, unknown> => {
  if (properties?.isLeaf !== false) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(properties.value).map(([propertyName, node]) => [
      propertyName,
      node.isLeaf ? generateFakeValue(node.type) : null,
    ]),
  );
};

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
    properties: buildFakeProperties(properties),
  };
};
