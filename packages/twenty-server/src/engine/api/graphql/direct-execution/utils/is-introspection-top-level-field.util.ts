import { type FieldNode } from 'graphql';

const INTROSPECTION_FIELD_NAMES = new Set(['__schema', '__type']);

export const isIntrospectionTopLevelField = (field: FieldNode): boolean =>
  INTROSPECTION_FIELD_NAMES.has(field.name.value);
