import { isDefined } from '@/utils';

const sortedKeysBySchema = new WeakMap<object, string[]>();

export const getCachedSortedSchemaKeys = (schema: object): string[] => {
  const knownKeys = sortedKeysBySchema.get(schema);

  if (isDefined(knownKeys)) {
    return knownKeys;
  }

  const sortedKeys = Object.keys(schema).sort();

  sortedKeysBySchema.set(schema, sortedKeys);

  return sortedKeys;
};
