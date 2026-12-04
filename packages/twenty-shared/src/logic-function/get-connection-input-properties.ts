import { isObject } from '@sniptt/guards';

import { isPlainObject } from '@/utils/typeguard/isPlainObject';
import {
  type InputSchema,
  type InputSchemaProperty,
} from '@/workflow/types/InputSchema';

export type ConnectionInputProperty = {
  propertyPath: string[];
  connectionProviderName: string | undefined;
  value: unknown;
};

const collectConnectionInputProperties = ({
  properties,
  input,
  parentPath,
}: {
  properties: NonNullable<InputSchemaProperty['properties']>;
  input: unknown;
  parentPath: string[];
}): ConnectionInputProperty[] =>
  Object.entries(properties).flatMap(([propertyName, property]) => {
    const propertyPath = [...parentPath, propertyName];
    const value = isPlainObject(input) ? input[propertyName] : undefined;

    if (property.type === 'connection') {
      return [
        {
          propertyPath,
          connectionProviderName: property.connectionProviderName,
          value,
        },
      ];
    }

    return isObject(property.properties)
      ? collectConnectionInputProperties({
          properties: property.properties,
          input: value,
          parentPath: propertyPath,
        })
      : [];
  });

// Walks nested objects the way the step form renders them
export const getConnectionInputProperties = ({
  inputSchema,
  input,
}: {
  inputSchema: InputSchema | undefined;
  input: unknown;
}): ConnectionInputProperty[] => {
  const root = inputSchema?.[0];

  if (root?.type !== 'object' || !isObject(root.properties)) {
    return [];
  }

  return collectConnectionInputProperties({
    properties: root.properties,
    input,
    parentPath: [],
  });
};
