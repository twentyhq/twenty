import { enrichAccessGroupTableSchema } from 'src/engine/permissions/access-group/utils/enrich-access-group-table-schema.util';
import { enrichRecordTableSchemaWithAccessGroupIds } from 'src/engine/permissions/access-group/utils/enrich-record-table-schema-with-access-group-ids.util';
import { enrichRecordTableSchemaWithIsPrivate } from 'src/engine/permissions/private-record/utils/enrich-record-table-schema-with-is-private.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type WorkspaceSchemaIndexDefinition } from 'src/engine/twenty-orm/workspace-schema-manager/types/workspace-schema-index-definition.type';

// Unique indexes enforce constraints from the first insert, so they are never deferred.
export const getDeferrableRecordPermissionIndexDefinitions = ({
  objectMetadata,
}: {
  objectMetadata: Pick<FlatObjectMetadata, 'id' | 'universalIdentifier'>;
}): WorkspaceSchemaIndexDefinition[] =>
  enrichRecordTableSchemaWithIsPrivate({
    objectMetadata,
    tableSchema: enrichRecordTableSchemaWithAccessGroupIds({
      objectMetadata,
      tableSchema: enrichAccessGroupTableSchema({
        objectMetadata,
        tableSchema: { columnDefinitions: [], indexDefinitions: [] },
      }),
    }),
  }).indexDefinitions.filter((indexDefinition) => !indexDefinition.isUnique);
