import { msg } from '@lingui/core/macro';
import { type DatabaseCrudOperation } from 'twenty-shared/ai';
import { MUTATION_MAX_MERGE_RECORDS } from 'twenty-shared/constants';

import { FILTER_RANGE_HINT } from 'src/engine/core-modules/record-crud/constants/filter-range-hint.constant';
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
    verb: msg`Search`,
    isPlural: true,
    isReadOnly: true,
    shouldResolveRelationTargets: true,
    isAvailable: ({ canReadRecords }) => canReadRecords,
    buildDescription: ({ labelPlural }) =>
      `Search ${labelPlural} records. Filter fields are top-level arguments, one key per field: { id: { eq: "record-id" } }; composite fields take their sub-field: { <field>: { <subField>: { ilike: "%ada%" } } }; relations take a filter on the related record's fields, one relation deep: { <relation>: { name: { ilike: "%acme%" } } }. Never wrap them in a "filter" object or put a bare operator like "eq" at the top level. Each field takes exactly one operator. ${FILTER_RANGE_HINT} Combine conditions with and/or/not, page with limit/offset, sort with orderBy. Returns the matching records, the total "count" and "hasNextPage": when it is true, more records match, so raise the offset or limit before concluding a record is absent, answering a count or listing every match.`,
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
    shouldResolveRelationTargets: true,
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
    verb: msg`Delete`,
    isPlural: false,
    isDestructive: true,
    approval: { template: 'recordDelete' },
    isAvailable: ({ canSoftDeleteRecords, canBeManagedByAutomation }) =>
      canSoftDeleteRecords && canBeManagedByAutomation,
    buildDescription: ({ labelSingular, snakePlural }) =>
      `Delete a ${labelSingular} record by marking it as deleted. The record is hidden from normal queries and can be restored with restore_many_${snakePlural}. Use this to remove records.`,
    buildInputSchema: () => DELETE_TOOL_INPUT_SCHEMA,
  },
  delete_many: {
    verb: msg`Delete`,
    isPlural: true,
    isDestructive: true,
    isAvailable: ({ canSoftDeleteRecords, canBeManagedByAutomation }) =>
      canSoftDeleteRecords && canBeManagedByAutomation,
    buildDescription: ({ labelPlural, snakePlural }) =>
      `Soft-delete multiple ${labelPlural} records matching a filter in a single operation. Deleted records are hidden from normal queries and can be restored with restore_many_${snakePlural}. WARNING: Use specific filters to avoid unintended mass deletions.`,
    buildInputSchema: ({ objectMetadata, unreadableFieldMetadataIds }) =>
      generateBulkDeleteToolInputSchema({
        objectMetadata,
        unreadableFieldMetadataIds,
      }),
  },
  restore_many: {
    verb: msg`Restore`,
    isPlural: true,
    isAvailable: ({ canSoftDeleteRecords, canBeManagedByAutomation }) =>
      canSoftDeleteRecords && canBeManagedByAutomation,
    buildDescription: ({ labelPlural }) =>
      `Restore soft-deleted ${labelPlural} records matching a filter, making them visible again. Find deleted records first with a deletedAt filter: { deletedAt: { is: "NOT_NULL" } }. Returns the ids of the restored records.`,
    buildInputSchema: ({ objectMetadata, unreadableFieldMetadataIds }) =>
      generateBulkDeleteToolInputSchema({
        objectMetadata,
        unreadableFieldMetadataIds,
        filterDescription:
          'Filter to select which deleted records to restore; use { id: { in: [...] } } to restore by id. Supports field-level filters and logical operators (or, and, not).',
      }),
  },
  destroy_many: {
    verb: msg`Permanently delete`,
    isPlural: true,
    isDestructive: true,
    isAvailable: ({ canDestroyRecords, canBeManagedByAutomation }) =>
      canDestroyRecords && canBeManagedByAutomation,
    buildDescription: ({ labelPlural, snakePlural }) =>
      `Permanently delete ${labelPlural} records matching a filter. This cannot be undone. Matches active and soft-deleted records alike; to empty the trash only, add { deletedAt: { is: "NOT_NULL" } }. To remove records reversibly, use delete_many_${snakePlural}. State how many records match and wait for confirmation first.`,
    buildInputSchema: ({ objectMetadata, unreadableFieldMetadataIds }) =>
      generateBulkDeleteToolInputSchema({
        objectMetadata,
        unreadableFieldMetadataIds,
        filterDescription:
          'Filter to select which records to permanently delete; use { id: { in: [...] } } to target ids. Matches active and soft-deleted records alike. Supports field-level filters and logical operators (or, and, not).',
      }),
  },
  merge_many: {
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
