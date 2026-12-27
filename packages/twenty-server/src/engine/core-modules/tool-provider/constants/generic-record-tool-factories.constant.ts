import {
  GENERIC_RECORD_TOOL_OPERATION_BY_NAME,
  type GenericRecordToolName,
} from 'twenty-shared/ai';
import {
  MUTATION_MAX_MERGE_RECORDS,
  QUERY_MAX_RECORDS,
} from 'twenty-shared/constants';
import { z } from 'zod';

import { RECORD_FILTER_DESCRIPTION } from 'src/engine/core-modules/record-crud/constants/record-filter-description.constant';
import { FIND_RECORDS_TOOL_DEFAULT_LIMIT } from 'src/engine/core-modules/record-crud/constants/find-records-tool-default-limit.constant';
import { GROUP_BY_RECORDS_TOOL_DEFAULT_LIMIT } from 'src/engine/core-modules/record-crud/constants/group-by-records-tool-default-limit.constant';
import { GROUP_BY_RECORDS_TOOL_MAX_DIMENSIONS } from 'src/engine/core-modules/record-crud/constants/group-by-records-tool-max-dimensions.constant';
import { WRITE_RECORDS_TOOL_MAX_RECORDS } from 'src/engine/core-modules/record-crud/constants/write-records-tool-max-records.constant';
import { assertStrictToolInputSchemaOrThrow } from 'src/engine/core-modules/tool-provider/utils/assert-strict-tool-input-schema-or-throw.util';
import { buildInvalidToolArgumentsOutput } from 'src/engine/core-modules/tool/utils/build-invalid-tool-arguments-output.util';
import { type GenericRecordToolFactory } from 'src/engine/core-modules/tool-provider/types/generic-record-tool-factory.type';

const FIELD_NAMES_HINT =
  'Call list_fields({ objectName }) for the field names and types of an object.';

const FIELD_VALUES_HINT =
  'Composite fields take an object of sub-fields: FULL_NAME { firstName, lastName }, EMAILS { primaryEmail, additionalEmails }, PHONES { primaryPhoneNumber, primaryPhoneCallingCode }, LINKS { primaryLinkUrl }, CURRENCY { amountMicros, currencyCode } (amount × 1,000,000), ADDRESS { addressStreet1, addressCity, addressCountry }, RICH_TEXT { markdown }, AVATAR { iconName, iconColor, emoji, backgroundColor, files } (only one of iconName "IconRocket", emoji or files [{ fileId, label }]; colors are names such as "blue"). A many-to-one relation takes <name>Id, or the relation name with { connect: { where: <unique field> } }, { disconnect: true } or, when creating, { create: { ...fields } } to create the related record in the same call.';

const objectName = z
  .string()
  .min(1)
  .describe(
    'Object to operate on, singular or plural (e.g. "company" or "companies"). get_workspace_schema lists the objects of this workspace.',
  );

const filter = z.record(z.string(), z.unknown());

const record = z.record(z.string(), z.unknown());

const records = z
  .array(record)
  .min(1)
  .max(WRITE_RECORDS_TOOL_MAX_RECORDS)
  .describe(
    `Records keyed by field name. Maximum ${WRITE_RECORDS_TOOL_MAX_RECORDS} per call. ${FIELD_VALUES_HINT} ${FIELD_NAMES_HINT}`,
  );

const findRecordsInputSchema = z.strictObject({
  objectName,
  select: z
    .array(z.string())
    .min(1)
    .describe(
      "Fields to include in the response. Use '*' to return all fields, or list specific field names. Relation fields resolve to related records as {id, label} summaries.",
    ),
  filter: filter.optional().describe(RECORD_FILTER_DESCRIPTION),
  orderBy: z
    .array(z.record(z.string(), z.unknown()))
    .optional()
    .describe(
      'Sort criteria, one field per item: [{ createdAt: "DescNullsLast" }]. Directions: AscNullsFirst, AscNullsLast, DescNullsFirst, DescNullsLast. Composite fields take an object with one sub-field.',
    ),
  limit: z
    .number()
    .int('expected a positive integer')
    .positive('expected a positive integer')
    .default(FIND_RECORDS_TOOL_DEFAULT_LIMIT)
    .describe(
      `Maximum number of records to return (default: ${FIND_RECORDS_TOOL_DEFAULT_LIMIT}, max: ${QUERY_MAX_RECORDS}). Start small and increase only if needed.`,
    ),
  offset: z
    .number()
    .int()
    .optional()
    .describe('Number of records to skip (default: 0).'),
});

const groupRecordsInputSchema = z.strictObject({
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
  filter: filter.optional().describe(RECORD_FILTER_DESCRIPTION),
  limit: z
    .number()
    .int('expected a positive integer')
    .positive('expected a positive integer')
    .default(GROUP_BY_RECORDS_TOOL_DEFAULT_LIMIT)
    .describe(
      `Maximum number of groups to return (default: ${GROUP_BY_RECORDS_TOOL_DEFAULT_LIMIT}, max: ${QUERY_MAX_RECORDS}).`,
    ),
  orderBy: z
    .enum(['ASC', 'DESC'])
    .optional()
    .describe('Order groups by aggregate value. DESC (default) gives top N.'),
});

const createRecordsInputSchema = z.strictObject({ objectName, records });

const updateRecordInputSchema = z.strictObject({
  objectName,
  id: z.uuid().describe('The UUID of the record to update.'),
  data: record.describe(
    `Field values to change, keyed by field name. Unspecified fields stay unchanged. ${FIELD_VALUES_HINT} ${FIELD_NAMES_HINT}`,
  ),
});

const updateRecordsInputSchema = z.strictObject({
  objectName,
  filter: filter.describe(
    `Selects the records to update. A broad filter updates many records at once: verify its scope with find_records first. ${RECORD_FILTER_DESCRIPTION}`,
  ),
  data: record.describe(
    `Field values applied identically to every matching record. ${FIELD_VALUES_HINT} An AVATAR icon, emoji or image cannot be set on several records at once: use upsert_records.`,
  ),
});

const buildFilteredRecordsInputSchema = (filterDescription: string) =>
  z.strictObject({
    objectName,
    filter: filter.describe(
      `${filterDescription} ${RECORD_FILTER_DESCRIPTION}`,
    ),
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

const mergeRecordsInputSchema = z.strictObject({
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
  TSchema extends z.ZodType<{ objectName: string }>,
>({
  name,
  description,
  inputSchema,
  toOperationArguments = ({ objectName: _objectName, ...operationArguments }) =>
    operationArguments,
}: {
  name: GenericRecordToolName;
  description: string;
  inputSchema: TSchema;
  toOperationArguments?: (input: z.infer<TSchema>) => Record<string, unknown>;
}): GenericRecordToolFactory => {
  assertStrictToolInputSchemaOrThrow({ toolName: name, inputSchema });

  return {
    name,
    description,
    inputSchema,
    parseCall: async (parameters) => {
      const parsed = await inputSchema.safeParseAsync(parameters);

      if (!parsed.success) {
        return {
          isValid: false,
          output: buildInvalidToolArgumentsOutput({
            toolName: name,
            error: parsed.error,
          }),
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
      'Search the records of an object with filters, sorting and pagination. "count" is the total across pages unless marked unavailable. Do not paginate for a known total. If "hasNextPage" is true, advance the offset to list more rows or check for an absent record.',
    inputSchema: findRecordsInputSchema,
  }),
  defineGenericRecordTool({
    name: 'group_records',
    description:
      'Group the records of an object by one or two fields and compute an aggregate per group. Use for questions like "how many deals per stage?" or "total revenue by company". "groupCount" counts returned groups only. At the limit, more groups may exist.',
    inputSchema: groupRecordsInputSchema,
  }),
  defineGenericRecordTool({
    name: 'create_records',
    description:
      'Create one or more records of an object. Returns the created records.',
    inputSchema: createRecordsInputSchema,
  }),
  defineGenericRecordTool({
    name: 'update_record',
    description:
      'Update one record by id. Only the fields passed in data change.',
    inputSchema: updateRecordInputSchema,
    // update_one takes the record's fields flat, as the approval form edits them
    toOperationArguments: ({ id, data }) => ({ ...data, id }),
  }),
  defineGenericRecordTool({
    name: 'update_records',
    description:
      'Apply the SAME field values to every record matching a filter (e.g. a bulk status change). When each record needs its own values, use upsert_records.',
    inputSchema: updateRecordsInputSchema,
  }),
  defineGenericRecordTool({
    name: 'upsert_records',
    description:
      'Insert or update several records, each with its own values. Existing records are matched by id or unique fields and updated; the others are created.',
    inputSchema: createRecordsInputSchema,
  }),
  defineGenericRecordTool({
    name: 'delete_records',
    description:
      'Soft-delete the records matching a filter. Deleted records are hidden from normal queries and can be brought back with restore_records.',
    inputSchema: deleteRecordsInputSchema,
  }),
  defineGenericRecordTool({
    name: 'restore_records',
    description:
      'Restore soft-deleted records matching a filter, making them visible again. Find them first with find_records and a deletedAt filter.',
    inputSchema: restoreRecordsInputSchema,
  }),
  defineGenericRecordTool({
    name: 'destroy_records',
    description:
      'Permanently delete the records matching a filter. This cannot be undone: prefer delete_records unless the user asked for permanent deletion. Matches active and soft-deleted records alike; to empty the trash only, add deletedAt: { is: "NOT_NULL" } to the filter.',
    inputSchema: destroyRecordsInputSchema,
  }),
  defineGenericRecordTool({
    name: 'merge_records',
    description: `Merge 2 to ${MUTATION_MAX_MERGE_RECORDS} duplicate records into one, like the Merge action in the app. The record at conflictPriorityIndex is kept, its empty fields are filled from the others, and every linked record is moved to it. The other records are permanently deleted. Call it with dryRun: true first to preview the result.`,
    inputSchema: mergeRecordsInputSchema,
  }),
];
