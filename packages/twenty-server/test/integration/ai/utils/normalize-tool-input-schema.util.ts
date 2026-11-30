import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

const RECORD_FILTER_NAME = 'RecordFilter';

const isRecordFilterJsonSchema = (schema: unknown) =>
  isPlainObject(schema) &&
  isPlainObject(schema.properties) &&
  isDefined(schema.properties.or);

const inlineReferences = ({
  schema,
  definitions,
}: {
  schema: unknown;
  definitions: Record<string, unknown>;
}): unknown => {
  if (Array.isArray(schema)) {
    return schema.map((item) =>
      inlineReferences({ schema: item, definitions }),
    );
  }

  if (!isPlainObject(schema)) {
    return schema;
  }

  const { $ref, $defs: _definitions, ...keywords } = schema;

  const inlinedKeywords = Object.fromEntries(
    Object.entries(keywords).map(([keyword, value]) => [
      keyword,
      inlineReferences({ schema: value, definitions }),
    ]),
  );

  if (!isNonEmptyString($ref)) {
    return inlinedKeywords;
  }

  const definitionName = $ref.replace('#/$defs/', '');
  const definition = definitions[definitionName];

  // Record filters reference themselves, and relation filters get their own snapshot
  if (isRecordFilterJsonSchema(definition)) {
    return { ...inlinedKeywords, $ref: definitionName };
  }

  const inlinedDefinition = inlineReferences({
    schema: definition,
    definitions,
  });

  if (!isPlainObject(inlinedDefinition)) {
    return inlinedDefinition;
  }

  return { ...inlinedDefinition, ...inlinedKeywords };
};

export const normalizeToolInputSchema = ({
  inputSchema,
}: {
  inputSchema: unknown;
}): {
  inputSchema: unknown;
  recordFilter: unknown;
  relationRecordFilters: Record<string, unknown>;
} => {
  const definitions =
    isPlainObject(inputSchema) && isPlainObject(inputSchema.$defs)
      ? inputSchema.$defs
      : {};

  return {
    inputSchema: inlineReferences({ schema: inputSchema, definitions }),
    recordFilter: inlineReferences({
      schema: definitions[RECORD_FILTER_NAME],
      definitions,
    }),
    relationRecordFilters: Object.fromEntries(
      Object.entries(definitions)
        .filter(
          ([definitionName, definition]) =>
            definitionName !== RECORD_FILTER_NAME &&
            isRecordFilterJsonSchema(definition),
        )
        .map(([definitionName, definition]) => [
          definitionName,
          inlineReferences({ schema: definition, definitions }),
        ]),
    ),
  };
};
