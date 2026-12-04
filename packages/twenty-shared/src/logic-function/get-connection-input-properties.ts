import { isObject } from '@sniptt/guards';

import { type InputSchema } from '@/workflow/types/InputSchema';

export type ConnectionInputProperty = {
  propertyName: string;
  connectionProviderName: string | undefined;
};

export const getConnectionInputProperties = (
  inputSchema: InputSchema | undefined,
): ConnectionInputProperty[] => {
  const root = inputSchema?.[0];

  if (root?.type !== 'object' || !isObject(root.properties)) {
    return [];
  }

  return Object.entries(root.properties)
    .filter(([, property]) => property.type === 'connection')
    .map(([propertyName, property]) => ({
      propertyName,
      connectionProviderName: property.connectionProviderName,
    }));
};
