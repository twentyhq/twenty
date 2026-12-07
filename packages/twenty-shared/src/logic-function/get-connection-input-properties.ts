import { isObject } from '@sniptt/guards';

import { type InputSchemaProperty } from '@/workflow/types/InputSchema';

// Only the keys read here, so the SDK's manifest-typed schemas are accepted too
type ConnectionInputSchemaProperty = Pick<
  InputSchemaProperty,
  'connectionProviderName'
> & {
  type: string;
  properties?: Record<string, ConnectionInputSchemaProperty>;
};

export type ConnectionInputProperty = {
  propertyPath: string[];
  connectionProviderName: string | undefined;
};

const collectConnectionInputProperties = ({
  properties,
  parentPath,
}: {
  properties: Record<string, ConnectionInputSchemaProperty>;
  parentPath: string[];
}): ConnectionInputProperty[] =>
  Object.entries(properties).flatMap(([propertyName, property]) => {
    const propertyPath = [...parentPath, propertyName];

    if (property.type === 'connection') {
      return [
        {
          propertyPath,
          connectionProviderName: property.connectionProviderName,
        },
      ];
    }

    return isObject(property.properties)
      ? collectConnectionInputProperties({
          properties: property.properties,
          parentPath: propertyPath,
        })
      : [];
  });

export const getConnectionInputProperties = ({
  inputSchema,
}: {
  inputSchema: ConnectionInputSchemaProperty[] | undefined;
}): ConnectionInputProperty[] => {
  const root = inputSchema?.[0];

  if (root?.type !== 'object' || !isObject(root.properties)) {
    return [];
  }

  return collectConnectionInputProperties({
    properties: root.properties,
    parentPath: [],
  });
};
