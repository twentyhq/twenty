import { isObject } from '@sniptt/guards';

import { isPlainObject } from '@/utils/typeguard/isPlainObject';
import { type InputSchemaProperty } from '@/workflow/types/InputSchema';

// Only the keys read here, so the SDK's manifest-typed schemas are accepted too
type ConnectionInputSchemaProperty = Pick<
  InputSchemaProperty,
  'connectionProviderUniversalIdentifier'
> & {
  type: string;
  properties?: Record<string, ConnectionInputSchemaProperty>;
};

export type ConnectionInputProperty = {
  propertyPath: string[];
  connectionProviderUniversalIdentifier: string | undefined;
  value: unknown;
};

const collectConnectionInputProperties = ({
  properties,
  input,
  parentPath,
}: {
  properties: Record<string, ConnectionInputSchemaProperty>;
  input: unknown;
  parentPath: string[];
}): ConnectionInputProperty[] =>
  Object.entries(properties).flatMap(([propertyName, property]) => {
    const propertyPath = [...parentPath, propertyName];
    // A variable on an enclosing object stands for the whole subtree, so it is reported as the value
    const value = isPlainObject(input) ? input[propertyName] : input;

    if (property.type === 'connection') {
      return [
        {
          propertyPath,
          connectionProviderUniversalIdentifier:
            property.connectionProviderUniversalIdentifier,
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

export const getConnectionInputProperties = ({
  inputSchema,
  input,
}: {
  inputSchema: ConnectionInputSchemaProperty[] | undefined;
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
