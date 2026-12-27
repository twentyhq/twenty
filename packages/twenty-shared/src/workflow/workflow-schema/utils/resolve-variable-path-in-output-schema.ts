import { isDefined, isPlainObject } from '@/utils';
import { OUTPUT_SCHEMA_MAX_COLLECTED_PATHS } from '@/workflow/workflow-schema/constants/OutputSchemaMaxCollectedPaths';
import { VARIABLE_PATH_MAX_LENGTH } from '@/workflow/workflow-schema/constants/VariablePathMaxLength';
import { getCachedSortedSchemaKeys } from '@/workflow/workflow-schema/utils/get-cached-sorted-schema-keys';
import { isBoolean, isString } from 'class-validator';

export type ResolvedVariable = {
  found: boolean;
  type?: string;
  label?: string;
};

const NOT_FOUND: ResolvedVariable = { found: false };

const UNDESCRIBED_LEAF_TYPES = ['RAW_JSON', 'unknown'];

const LIST_LEAF_TYPES = ['array', 'ARRAY', 'MULTI_SELECT', 'FILES'];

type SchemaField = {
  isLeaf: boolean;
  type?: string;
  label?: string;
  value?: unknown;
};

const isSchemaField = (value: unknown): value is SchemaField =>
  isPlainObject(value) && isBoolean(value.isLeaf);

const isRecordOutputSchema = (
  value: unknown,
): value is { fields: Record<string, unknown> } =>
  isPlainObject(value) &&
  value['_outputSchemaType'] === 'RECORD' &&
  isPlainObject(value['fields']);

const isFindRecordsOutputSchema = (
  value: unknown,
): value is { first: SchemaField; all?: unknown; totalCount: SchemaField } =>
  isPlainObject(value) &&
  !('_outputSchemaType' in value) &&
  isSchemaField(value['first']) &&
  value['first'].isLeaf === false &&
  isRecordOutputSchema(value['first'].value) &&
  isSchemaField(value['totalCount']);

const fieldResult = (field: SchemaField): ResolvedVariable => ({
  found: true,
  type: isString(field.type) ? field.type : undefined,
  label: isString(field.label) ? field.label : undefined,
});

const resolveInsideLeaf = (
  field: SchemaField,
  segments: string[],
): ResolvedVariable => {
  const [segment, ...rest] = segments;

  if (!isString(field.type) || !isString(segment)) {
    return NOT_FOUND;
  }

  if (UNDESCRIBED_LEAF_TYPES.includes(field.type)) {
    return { found: true };
  }

  const isItemOrLength =
    /^\d+$/.test(segment) || (segment === 'length' && rest.length === 0);

  return LIST_LEAF_TYPES.includes(field.type) && isItemOrLength
    ? { found: true }
    : NOT_FOUND;
};

const descendIntoField = (
  field: SchemaField,
  segments: string[],
): ResolvedVariable => {
  if (segments.length === 0) {
    return fieldResult(field);
  }

  if (field.isLeaf) {
    return resolveInsideLeaf(field, segments);
  }

  return resolveInSchema(field.value, segments);
};

const hasKeyStartingWith = (sortedKeys: string[], prefix: string): boolean => {
  let low = 0;
  let high = sortedKeys.length;

  while (low < high) {
    const middle = Math.floor((low + high) / 2);

    if (sortedKeys[middle]! < prefix) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  return sortedKeys[low]?.startsWith(prefix) ?? false;
};

const resolveInFieldsMap = (
  fields: Record<string, unknown>,
  segments: string[],
): ResolvedVariable => {
  for (let length = 1; length <= segments.length; length++) {
    const candidateKey = segments.slice(0, length).join('.');
    const field = fields[candidateKey];

    if (isSchemaField(field)) {
      return descendIntoField(field, segments.slice(length));
    }
  }

  const pathPrefix = `${segments.join('.')}.`;

  return hasKeyStartingWith(getCachedSortedSchemaKeys(fields), pathPrefix)
    ? { found: true }
    : NOT_FOUND;
};

const resolveInFindRecords = (
  schema: { first: SchemaField; totalCount: unknown },
  segments: string[],
): ResolvedVariable => {
  const [searchResultKey, ...rest] = segments;

  if (searchResultKey === 'first') {
    if (rest.length === 0) {
      return fieldResult(schema.first);
    }

    return resolveInSchema(schema.first.value, rest);
  }

  if (searchResultKey === 'all' || searchResultKey === 'totalCount') {
    const field = (schema as Record<string, unknown>)[searchResultKey];

    return isSchemaField(field) ? descendIntoField(field, rest) : NOT_FOUND;
  }

  return NOT_FOUND;
};

const resolveInGenericMap = (
  map: Record<string, unknown>,
  segments: string[],
): ResolvedVariable => {
  const [segment, ...rest] = segments;

  if (!isDefined(segment)) {
    return NOT_FOUND;
  }

  const field = map[segment];

  if (isSchemaField(field)) {
    return descendIntoField(field, rest);
  }

  if (isDefined(field)) {
    if (rest.length === 0) {
      return { found: true };
    }

    if (isPlainObject(field)) {
      return resolveInGenericMap(field, rest);
    }

    return NOT_FOUND;
  }

  return NOT_FOUND;
};

export const resolveInSchema = (
  schema: unknown,
  segments: string[],
): ResolvedVariable => {
  if (segments.length === 0 || !isPlainObject(schema)) {
    return NOT_FOUND;
  }

  if (isRecordOutputSchema(schema)) {
    return resolveInFieldsMap(schema.fields, segments);
  }

  if (isFindRecordsOutputSchema(schema)) {
    return resolveInFindRecords(schema, segments);
  }

  return resolveInGenericMap(schema, segments);
};

export const resolveVariablePathInOutputSchema = ({
  schema,
  propertyPath,
}: {
  schema: unknown;
  propertyPath: string[];
}): ResolvedVariable =>
  propertyPath.join('.').length > VARIABLE_PATH_MAX_LENGTH
    ? NOT_FOUND
    : resolveInSchema(schema, propertyPath);

const addFieldsMapPaths = ({
  fields,
  prefix,
  paths,
}: {
  fields: Record<string, unknown>;
  prefix: string;
  paths: string[];
}): void => {
  for (const [key, field] of Object.entries(fields)) {
    if (paths.length >= OUTPUT_SCHEMA_MAX_COLLECTED_PATHS) {
      return;
    }

    const path = `${prefix}${key}`;

    if (path.length > VARIABLE_PATH_MAX_LENGTH) {
      continue;
    }

    if (isSchemaField(field)) {
      paths.push(path);

      if (field.isLeaf) {
        continue;
      }

      const value = field.value;

      if (isRecordOutputSchema(value)) {
        addFieldsMapPaths({
          fields: value.fields,
          prefix: `${path}.`,
          paths,
        });
      } else if (isPlainObject(value)) {
        addFieldsMapPaths({ fields: value, prefix: `${path}.`, paths });
      }
    } else if (isDefined(field)) {
      paths.push(path);

      if (isPlainObject(field)) {
        addFieldsMapPaths({ fields: field, prefix: `${path}.`, paths });
      }
    }
  }
};

const collectFromFieldsMap = (fields: Record<string, unknown>): string[] => {
  const paths: string[] = [];

  addFieldsMapPaths({ fields, prefix: '', paths });

  return paths;
};

export const collectOutputSchemaVariablePaths = (schema: unknown): string[] => {
  if (!isPlainObject(schema)) {
    return [];
  }

  if (isRecordOutputSchema(schema)) {
    return collectFromFieldsMap(schema.fields);
  }

  if (isFindRecordsOutputSchema(schema)) {
    const paths: string[] = [];

    if (isSchemaField(schema.first)) {
      paths.push('first');

      for (const sub of collectOutputSchemaVariablePaths(schema.first.value)) {
        paths.push(`first.${sub}`);
      }
    }

    if (isDefined(schema.all)) {
      paths.push('all');
    }

    paths.push('totalCount');

    return paths;
  }

  return collectFromFieldsMap(schema);
};
