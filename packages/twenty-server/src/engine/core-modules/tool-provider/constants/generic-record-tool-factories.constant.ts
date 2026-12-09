import {
  GENERIC_RECORD_TOOL_OPERATION_BY_NAME,
  type GenericRecordToolName,
} from 'twenty-shared/ai';
import { MUTATION_MAX_MERGE_RECORDS } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { FILTER_RANGE_HINT } from 'src/engine/core-modules/record-crud/constants/filter-range-hint.constant';
import { FIND_RECORDS_TOOL_DEFAULT_LIMIT } from 'src/engine/core-modules/record-crud/constants/find-records-tool-default-limit.constant';
import { GROUP_BY_RECORDS_TOOL_DEFAULT_LIMIT } from 'src/engine/core-modules/record-crud/constants/group-by-records-tool-default-limit.constant';
import { GROUP_BY_RECORDS_TOOL_MAX_DIMENSIONS } from 'src/engine/core-modules/record-crud/constants/group-by-records-tool-max-dimensions.constant';
import { WRITE_RECORDS_TOOL_MAX_RECORDS } from 'src/engine/core-modules/record-crud/constants/write-records-tool-max-records.constant';
import { toStrictToolInputSchema } from 'src/engine/core-modules/tool-provider/utils/to-strict-tool-input-schema.util';
import { buildInvalidToolArgumentsOutput } from 'src/engine/core-modules/tool/utils/build-invalid-tool-arguments-output.util';
import { type GenericRecordToolFactory } from 'src/engine/core-modules/tool-provider/types/generic-record-tool-factory.type';

const FIELD_NAMES_HINT =
  'Call get_field_metadata({ objectName }) for the field names and types of an object.';

const FILTER_DESCRIPTION =
  'Conditions keyed by field name, each holding exactly one operator: { <field>: { eq | neq | in | gt | gte | lt | lte | like | ilike | startsWith | endsWith | is: "NULL" | "NOT_NULL" } }. ' +
  'Composite fields take their sub-field: { name: { firstName: { ilike: "%ada%" } } }, { emails: { primaryEmail: { eq: "a@b.com" } } }, { amount: { amountMicros: { gt: 1000000 } } }. ' +
  'Filter a relation by its join column: { companyId: { eq: "<uuid>" } }, or by fields of the related record, one relation deep: { company: { name: { ilike: "%acme%" } } }. On a supported one-to-many relation this matches if any related record matches: { people: { jobTitle: { ilike: "%cto%" } } }. ' +
  'Multi-select and array fields use containsAny, containsIlike or isEmptyArray. ' +
  'Combine with { and: [...] }, { or: [...] }, { not: {...} }. ' +
  'Deleted records are excluded unless the filter includes deletedAt: { deletedAt: { is: "NOT_NULL" } } lists them. ' +
  FILTER_RANGE_HINT;

const objectName = z
  .string()
  .min(1)
  .describe(
    'Object to operate on, singular or plural (e.g. "company" or "companies"). list_object_metadata_names lists the objects of this workspace.',
  );

const filter = z.record(z.string(), z.unknown());

const record = z.record(z.string(), z.unknown());

const records = z
  .array(record)
  .min(1)
  .max(WRITE_RECORDS_TOOL_MAX_RECORDS)
  .describe(
    `Records keyed by field name. Maximum ${WRITE_RECORDS_TOOL_MAX_RECORDS} per call. Composite fields take an object of sub-fields, relations take <name>Id. ${FIELD_NAMES_HINT}`,
  );

const findRecordsInputSchema = z.object({
  objectName,
  select: z
    .array(z.string())
    .min(1)
    .describe(
      "Fields to include in the response. Use '*' to return all fields, or list specific field names. Relation fields resolve to related records as {id, label} summaries.",
    ),
  filter: filter.optional().describe(FILTER_DESCRIPTION),
  orderBy: z
    .array(z.record(z.string(), z.unknown()))
    .optional()
    .describe(
      'Sort criteria, one field per item: [{ createdAt: "DescNullsLast" }]. Directions: AscNullsFirst, AscNullsLast, DescNullsFirst, DescNullsLast. Composite fields take an object with one sub-field.',
    ),
  limit: z
    .number()
    .int()
    .positive()
    .default(FIND_RECORDS_TOOL_DEFAULT_LIMIT)
    .describe(
      `Maximum number of records to return (default: ${FIND_RECORDS_TOOL_DEFAULT_LIMIT}, max: 100). Start small and increase only if needed.`,
    ),
  offset: z
    .number()
    .int()
    .optional()
    .describe('Number of records to skip (default: 0).'),
});

const groupRecordsInputSchema = z.object({
  objectName,
  groupBy: z
    .array(z.record(z.string(), z.unknown()))
    .min(1)
    .max(GROUP_BY_RECORDS_TOOL_MAX_DIMENSIONS)
    .describe(
      `Fields to group by (max ${GROUP_BY_RECORDS_TOOL_MAX_DIMENSIONS}), one field per item: {"stage": true}, {"companyId": true}, {"createdAt": {"granularity": "MONTH", "timeZone": "UTC"}}, {"name": {"firstName": true}}.`,
    ),
  aggregateOperation: z
    .string()
    .optional()
    .describe(
      'Aggregate to compute per group: COUNT (default), SUM, AVG, MIN, MAX and others. Any operation other than COUNT requires aggregateFieldName.',
    ),
  aggregateFieldName: z
    .string()
    .optional()
    .describe(
      'Field to aggregate, with its sub-field for composites (e.g. "amount.amountMicros").',
    ),
  filter: filter.optional().describe(FILTER_DESCRIPTION),
  limit: z
    .number()
    .int()
    .positive()
    .default(GROUP_BY_RECORDS_TOOL_DEFAULT_LIMIT)
    .describe(
      `Maximum number of groups to return (default: ${GROUP_BY_RECORDS_TOOL_DEFAULT_LIMIT}, max: 100).`,
    ),
  orderBy: z
    .enum(['ASC', 'DESC'])
    .optional()
    .describe('Order groups by aggregate value. DESC (default) gives top N.'),
});

const createRecordsInputSchema = z.object({ objectName, records });

const updateRecordInputSchema = z.object({
  objectName,
  id: z.uuid().describe('The UUID of the record to update.'),
  data: record.describe(
    `Field values to change, keyed by field name. Unspecified fields stay unchanged. ${FIELD_NAMES_HINT}`,
  ),
});

const updateRecordsInputSchema = z.object({
  objectName,
  filter: filter.describe(
    `Selects the records to update. A broad filter updates many records at once: verify its scope with find_records first. ${FILTER_DESCRIPTION}`,
  ),
  data: record.describe(
    'Field values applied identically to every matching record.',
  ),
});

const buildFilteredRecordsInputSchema = (filterDescription: string) =>
  z.object({
    objectName,
    filter: filter.describe(`${filterDescription} ${FILTER_DESCRIPTION}`),
  });

const deleteRecordsInputSchema = buildFilteredRecordsInputSchema(
  'Selects the records to delete; use { id: { in: [...] } } to delete by id. A broad filter deletes many records at once: verify its scope with find_records first.',
);

const restoreRecordsInputSchema = buildFilteredRecordsInputSchema(
  'Selects the deleted records to restore; use { id: { in: [...] } } to restore by id.',
);

const destroyRecordsInputSchema = buildFilteredRecordsInputSchema(
  'Selects the records to permanently delete; use { id: { in: [...] } } to target ids.',
);

const mergeRecordsInputSchema = z.object({
  objectName,
  ids: z
    .array(z.uuid())
    .min(2)
    .max(MUTATION_MAX_MERGE_RECORDS)
    .describe('The UUIDs of the duplicate records to merge into one.'),
  conflictPriorityIndex: z
    .number()
    .int()
    .min(0)
    .describe(
      'The position in ids of the record to keep. Its values win when the records have conflicting values.',
    ),
  dryRun: z
    .boolean()
    .optional()
    .describe(
      'When true, returns the merged record as it would be saved without changing any data.',
    ),
});

const defineGenericRecordTool = <
  TSchema extends z.ZodType<{
    objectName: string;
    filter?: Record<string, unknown>;
  }>,
>({
  name,
  description,
  inputSchema,
  argumentNamesReadBesideFilter = [],
  toOperationArguments,
}: {
  name: GenericRecordToolName;
  description: string;
  inputSchema: TSchema;
  // The operation reads these from the same object as the filter fields, so a field sharing a name cannot be filtered
  argumentNamesReadBesideFilter?: string[];
  toOperationArguments: (input: z.infer<TSchema>) => Record<string, unknown>;
}): GenericRecordToolFactory => {
  const strictInputSchema = (
    inputSchema instanceof z.ZodObject
      ? toStrictToolInputSchema(inputSchema)
      : inputSchema
  ) as TSchema;

  return {
    name,
    description,
    inputSchema: strictInputSchema,
    parseCall: async (parameters) => {
      const parsed = await strictInputSchema.safeParseAsync(parameters);

      if (!parsed.success) {
        return {
          isValid: false,
          output: buildInvalidToolArgumentsOutput({
            toolName: name,
            error: parsed.error,
          }),
        };
      }

      const unfilterableFieldName = argumentNamesReadBesideFilter.find(
        (argumentName) => argumentName in (parsed.data.filter ?? {}),
      );

      if (isDefined(unfilterableFieldName)) {
        return {
          isValid: false,
          output: {
            success: false,
            message: `Cannot filter ${name} on "${unfilterableFieldName}"`,
            error: `A field named "${unfilterableFieldName}" cannot be used in the filter of ${name} because it is also an argument of the tool. Filter on another field.`,
          },
        };
      }

      return {
        isValid: true,
        objectName: parsed.data.objectName,
        operation: GENERIC_RECORD_TOOL_OPERATION_BY_NAME[name],
        args: toOperationArguments(parsed.data),
      };
    },
  };
};

// Same definitions in every workspace: the object is an argument, so clients that snapshot tools/list stay valid
export const GENERIC_RECORD_TOOL_FACTORIES: GenericRecordToolFactory[] = [
  defineGenericRecordTool({
    name: 'find_records',
    description:
      'Search the records of an object with filters, sorting and pagination. Returns the matching records, a "count" of total matches and a "hasNextPage" flag: when it is true, continue with a higher offset before concluding a record is absent or answering count questions.',
    inputSchema: findRecordsInputSchema,
    argumentNamesReadBesideFilter: ['limit', 'offset', 'orderBy', 'select'],
    toOperationArguments: ({
      objectName: _objectName,
      filter: recordFilter,
      ...rest
    }) => ({ ...recordFilter, ...rest }),
  }),
  defineGenericRecordTool({
    name: 'group_records',
    description:
      'Group the records of an object by one or two fields and compute an aggregate per group. Use for questions like "how many deals per stage?" or "total revenue by company".',
    inputSchema: groupRecordsInputSchema,
    argumentNamesReadBesideFilter: [
      'groupBy',
      'aggregateOperation',
      'aggregateFieldName',
      'limit',
      'orderBy',
    ],
    toOperationArguments: ({
      objectName: _objectName,
      filter: recordFilter,
      ...rest
    }) => ({ ...recordFilter, ...rest }),
  }),
  defineGenericRecordTool({
    name: 'create_records',
    description:
      'Create one or more records of an object. Returns the created records.',
    inputSchema: createRecordsInputSchema,
    toOperationArguments: (input) => ({ records: input.records }),
  }),
  defineGenericRecordTool({
    name: 'update_record',
    description:
      'Update one record by id. Only the fields passed in data change.',
    inputSchema: updateRecordInputSchema,
    toOperationArguments: ({ id, data }) => ({ ...data, id }),
  }),
  defineGenericRecordTool({
    name: 'update_records',
    description:
      'Apply the SAME field values to every record matching a filter (e.g. a bulk status change). When each record needs its own values, use upsert_records.',
    inputSchema: updateRecordsInputSchema,
    toOperationArguments: (input) => ({
      filter: input.filter,
      data: input.data,
    }),
  }),
  defineGenericRecordTool({
    name: 'upsert_records',
    description:
      'Insert or update several records, each with its own values. Existing records are matched by id or unique fields and updated; the others are created.',
    inputSchema: createRecordsInputSchema,
    toOperationArguments: (input) => ({ records: input.records }),
  }),
  defineGenericRecordTool({
    name: 'delete_records',
    description:
      'Soft-delete the records matching a filter. Deleted records are hidden from normal queries and can be brought back with restore_records.',
    inputSchema: deleteRecordsInputSchema,
    toOperationArguments: (input) => ({ filter: input.filter }),
  }),
  defineGenericRecordTool({
    name: 'restore_records',
    description:
      'Restore soft-deleted records matching a filter, making them visible again. Find them first with find_records and a deletedAt filter.',
    inputSchema: restoreRecordsInputSchema,
    toOperationArguments: (input) => ({ filter: input.filter }),
  }),
  defineGenericRecordTool({
    name: 'destroy_records',
    description:
      'Permanently delete the records matching a filter. This cannot be undone: prefer delete_records unless the user asked for permanent deletion. Matches active and soft-deleted records alike; to empty the trash only, add deletedAt: { is: "NOT_NULL" } to the filter.',
    inputSchema: destroyRecordsInputSchema,
    toOperationArguments: (input) => ({ filter: input.filter }),
  }),
  defineGenericRecordTool({
    name: 'merge_records',
    description: `Merge 2 to ${MUTATION_MAX_MERGE_RECORDS} duplicate records into one, like the Merge action in the app. The record at conflictPriorityIndex is kept, its empty fields are filled from the others, and every linked record is moved to it. The other records are permanently deleted. Call it with dryRun: true first to preview the result.`,
    inputSchema: mergeRecordsInputSchema,
    toOperationArguments: ({ ids, conflictPriorityIndex, dryRun }) => ({
      ids,
      conflictPriorityIndex,
      dryRun,
    }),
  }),
];
