import { msg } from '@lingui/core/macro';
import {
  type DatabaseCrudOperation,
  RECORDS_TOOL_WIDGET_NAME,
} from 'twenty-shared/ai';
import { MUTATION_MAX_MERGE_RECORDS } from 'twenty-shared/constants';

import { generateBulkDeleteToolInputSchema } from 'src/engine/core-modules/record-crud/json-schemas/bulk-delete-tool.json-schema';
import { DELETE_TOOL_INPUT_SCHEMA } from 'src/engine/core-modules/record-crud/json-schemas/delete-tool.json-schema';
import { FIND_ONE_TOOL_INPUT_SCHEMA } from 'src/engine/core-modules/record-crud/json-schemas/find-one-tool.json-schema';
import { generateFindToolInputSchema } from 'src/engine/core-modules/record-crud/json-schemas/find-tool.json-schema';
import { generateGroupByToolInputSchema } from 'src/engine/core-modules/record-crud/json-schemas/group-by-tool.json-schema';
import { MERGE_MANY_TOOL_INPUT_SCHEMA } from 'src/engine/core-modules/record-crud/json-schemas/merge-many-tool.json-schema';
import { generateCreateManyRecordInputSchema } from 'src/engine/core-modules/record-crud/utils/generate-create-many-record-input-schema.util';
import { generateCreateRecordInputSchema } from 'src/engine/core-modules/record-crud/utils/generate-create-record-input-schema.util';
import { generateUpdateManyRecordInputSchema } from 'src/engine/core-modules/record-crud/utils/generate-update-many-record-input-schema.util';
import { generateUpdateRecordInputSchema } from 'src/engine/core-modules/record-crud/utils/generate-update-record-input-schema.util';
import { type DatabaseCrudToolSpec } from 'src/engine/core-modules/tool-provider/types/database-crud-tool-spec.type';

// Insertion order is the order the tools of an object are listed in
export const DATABASE_CRUD_TOOL_SPECS: Record<
  DatabaseCrudOperation,
  DatabaseCrudToolSpec
> = {
  find_many: {
    widgetName: RECORDS_TOOL_WIDGET_NAME,
    verb: msg`Search`,
    isPlural: true,
    isReadOnly: true,
    usesRelationTargets: true,
    isAvailable: ({ canReadRecords }) => canReadRecords,
    buildDescription: ({ labelPlural }) =>
      `Search for ${labelPlural} records using flexible filtering criteria. Supports exact matches, pattern matching, ranges, and null checks. Use limit/offset for pagination and orderBy for sorting. Filter fields are top-level arguments — pass each field as its own key (e.g. { id: { eq: "record-id" } }; composite fields take their sub-field: { <field>: { <subField>: { ilike: "%ada%" } } }; relations take a filter on the related record's fields, one relation deep: { <relation>: { name: { ilike: "%acme%" } } }); do NOT wrap them in a "filter" object and do NOT place a bare operator like "ilike"/"eq" at the top level. Combine conditions with and/or/not. Returns an array of matching records with their full data, plus a "count" of total matches and a "hasNextPage" flag. When "hasNextPage" is true, more records match than were returned: continue with a higher offset (or increase the limit) before concluding a record is absent or answering count/enumeration questions.`,
    buildInputSchema: ({
      objectMetadata,
      unreadableFieldMetadataIds,
      relationTargetObjectMetadataById,
    }) =>
      generateFindToolInputSchema({
        objectMetadata,
        unreadableFieldMetadataIds,
        relationTargetObjectMetadataById,
      }),
  },
  find_one: {
    widgetName: RECORDS_TOOL_WIDGET_NAME,
    verb: msg`Find`,
    isPlural: false,
    isReadOnly: true,
    isAvailable: ({ canReadRecords }) => canReadRecords,
    buildDescription: ({ labelSingular }) =>
      `Retrieve a single ${labelSingular} by ID.`,
    buildInputSchema: () => FIND_ONE_TOOL_INPUT_SCHEMA,
  },
  group_by: {
    verb: msg`Group`,
    isPlural: true,
    isReadOnly: true,
    usesRelationTargets: true,
    isAvailable: ({ canReadRecords }) => canReadRecords,
    buildDescription: ({ labelPlural }) =>
      `Group ${labelPlural} records by one or two fields and compute an aggregate (COUNT, SUM, AVG, MIN, MAX, etc.). Use for questions like "how many deals per stage?" or "total revenue by company". Returns groups with dimension values and aggregate results, ordered by the aggregate value.`,
    buildInputSchema: ({
      objectMetadata,
      unreadableFieldMetadataIds,
      relationTargetObjectMetadataById,
    }) =>
      generateGroupByToolInputSchema({
        objectMetadata,
        unreadableFieldMetadataIds,
        relationTargetObjectMetadataById,
      }),
  },
  create_one: {
    widgetName: RECORDS_TOOL_WIDGET_NAME,
    verb: msg`Create`,
    isPlural: false,
    approval: { template: 'recordCreate' },
    isAvailable: ({ canCreateRecords, canBeManagedByAutomation }) =>
      canCreateRecords && canBeManagedByAutomation,
    buildDescription: ({ labelSingular }) =>
      `Create a new ${labelSingular} record. Provide all required fields and any optional fields you want to set. The system will automatically handle timestamps and IDs. Returns the created record with all its data.`,
    buildInputSchema: ({ objectMetadata, nonUpdatableFieldMetadataIds }) =>
      generateCreateRecordInputSchema({
        objectMetadata,
        nonUpdatableFieldMetadataIds,
      }),
  },
  create_many: {
    widgetName: RECORDS_TOOL_WIDGET_NAME,
    verb: msg`Create`,
    isPlural: true,
    isAvailable: ({ canCreateRecords, canBeManagedByAutomation }) =>
      canCreateRecords && canBeManagedByAutomation,
    buildDescription: ({ labelPlural }) =>
      `Create multiple ${labelPlural} records in a single call. Provide an array of records, each containing the required fields. Maximum 20 records per call. Returns the created records.`,
    buildInputSchema: ({ objectMetadata, nonUpdatableFieldMetadataIds }) =>
      generateCreateManyRecordInputSchema({
        objectMetadata,
        nonUpdatableFieldMetadataIds,
      }),
  },
  update_one: {
    widgetName: RECORDS_TOOL_WIDGET_NAME,
    verb: msg`Update`,
    isPlural: false,
    isDestructive: true,
    approval: { template: 'recordUpdate' },
    isAvailable: ({ canUpdateRecords, canBeManagedByAutomation }) =>
      canUpdateRecords && canBeManagedByAutomation,
    buildDescription: ({ labelSingular }) =>
      `Update an existing ${labelSingular} record. Provide the record ID and only the fields you want to change. Unspecified fields will remain unchanged. Returns the updated record with all current data.`,
    buildInputSchema: ({ objectMetadata, nonUpdatableFieldMetadataIds }) =>
      generateUpdateRecordInputSchema({
        objectMetadata,
        nonUpdatableFieldMetadataIds,
      }),
  },
  update_many: {
    widgetName: RECORDS_TOOL_WIDGET_NAME,
    verb: msg`Update`,
    isPlural: true,
    isDestructive: true,
    isAvailable: ({ canUpdateRecords, canBeManagedByAutomation }) =>
      canUpdateRecords && canBeManagedByAutomation,
    buildDescription: ({ labelPlural, snakePlural }) =>
      `Apply the SAME field values to all ${labelPlural} records matching a filter. Use when every matched record gets identical changes (e.g. bulk status change). For records that each have different data to update, use upsert_many_${snakePlural} instead. WARNING: Use specific filters to avoid unintended mass updates. Always verify the filter scope with a find query first.`,
    buildInputSchema: ({
      objectMetadata,
      unreadableFieldMetadataIds,
      nonUpdatableFieldMetadataIds,
    }) =>
      generateUpdateManyRecordInputSchema({
        objectMetadata,
        unreadableFieldMetadataIds,
        nonUpdatableFieldMetadataIds,
      }),
  },
  upsert_many: {
    widgetName: RECORDS_TOOL_WIDGET_NAME,
    verb: msg`Upsert`,
    isPlural: true,
    isDestructive: true,
    isAvailable: ({
      canCreateRecords,
      canUpdateRecords,
      canBeManagedByAutomation,
    }) => canCreateRecords && canUpdateRecords && canBeManagedByAutomation,
    buildDescription: ({ labelPlural, snakePlural }) =>
      `Insert or update multiple ${labelPlural} records in a single call, where each record has its own individual data. Use this instead of update_many_${snakePlural} when records need different field values. Existing records are matched by unique fields and updated; records with no match are created. Maximum 20 records per call. Returns the upserted records.`,
    buildInputSchema: ({ objectMetadata, nonUpdatableFieldMetadataIds }) =>
      generateCreateManyRecordInputSchema({
        objectMetadata,
        nonUpdatableFieldMetadataIds,
      }),
  },
  delete_one: {
    widgetName: RECORDS_TOOL_WIDGET_NAME,
    verb: msg`Delete`,
    isPlural: false,
    isDestructive: true,
    approval: { template: 'recordDelete' },
    isAvailable: ({ canSoftDeleteRecords, canBeManagedByAutomation }) =>
      canSoftDeleteRecords && canBeManagedByAutomation,
    buildDescription: ({ labelSingular }) =>
      `Delete a ${labelSingular} record by marking it as deleted. The record is hidden from normal queries. This is reversible. Use this to remove records.`,
    buildInputSchema: () => DELETE_TOOL_INPUT_SCHEMA,
  },
  delete_many: {
    widgetName: RECORDS_TOOL_WIDGET_NAME,
    verb: msg`Delete`,
    isPlural: true,
    isDestructive: true,
    isAvailable: ({ canSoftDeleteRecords, canBeManagedByAutomation }) =>
      canSoftDeleteRecords && canBeManagedByAutomation,
    buildDescription: ({ labelPlural }) =>
      `Soft-delete multiple ${labelPlural} records matching a filter in a single operation. Deleted records are hidden from normal queries and the operation is reversible. WARNING: Use specific filters to avoid unintended mass deletions.`,
    buildInputSchema: ({ objectMetadata, unreadableFieldMetadataIds }) =>
      generateBulkDeleteToolInputSchema({
        objectMetadata,
        unreadableFieldMetadataIds,
      }),
  },
  merge_many: {
    widgetName: RECORDS_TOOL_WIDGET_NAME,
    verb: msg`Merge`,
    isPlural: true,
    isDestructive: true,
    isAvailable: ({
      canUpdateRecords,
      canDestroyRecords,
      canBeManagedByAutomation,
      isSystem,
    }) =>
      canUpdateRecords &&
      canDestroyRecords &&
      canBeManagedByAutomation &&
      !isSystem,
    buildDescription: ({ labelPlural }) =>
      `Merge 2 to ${MUTATION_MAX_MERGE_RECORDS} duplicate ${labelPlural} records into one, like the Merge action in the app. The record at conflictPriorityIndex is kept: its empty fields are filled from the other records, its values win on conflicting values, multi-value fields (emails, phones, links, arrays) are combined, and every record linked to the other records (notes, tasks, related records) is moved to it. The other records are then permanently deleted, which cannot be undone. Use this instead of copying fields and deleting a record, which loses the linked records. Call it with dryRun: true first to preview the merged record.`,
    buildInputSchema: () => MERGE_MANY_TOOL_INPUT_SCHEMA,
  },
};
