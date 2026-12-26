import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type MetadataFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { computeFlatIndexNameOrThrow } from 'src/engine/metadata-modules/index-metadata/utils/compute-flat-index-name.util';
import { computeFlatIndexFieldColumnNames } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/index/utils/index-action-handler.utils';
import { getWorkspaceSchemaContextForMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-workspace-schema-context-for-migration.util';

const TARGET_OBJECT_NAMES = [
  'noteTarget',
  'taskTarget',
  'messageThreadTarget',
  'calendarEventTarget',
  'callTarget',
  'inboxThreadTarget',
] as const;

const TARGET_FIELD_NAMES = [
  'targetPerson',
  'targetCompany',
  'targetOpportunity',
] as const;

const LIVE_RECORD_WHERE_CLAUSE = '"deletedAt" IS NULL';

export type TargetIndexReplacement = {
  currentFlatIndexMetadata: FlatIndexMetadata;
  replacementFlatIndexMetadata: FlatIndexMetadata;
  tableName: string;
  columns: string[];
};

export const buildTargetIndexReplacements = ({
  workspaceId,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
  flatIndexMaps,
}: {
  workspaceId: string;
  flatObjectMetadataMaps: MetadataFlatEntityMaps<'objectMetadata'>;
  flatFieldMetadataMaps: MetadataFlatEntityMaps<'fieldMetadata'>;
  flatIndexMaps: MetadataFlatEntityMaps<'index'>;
}): TargetIndexReplacement[] =>
  TARGET_OBJECT_NAMES.flatMap((targetObjectName) => {
    const standardTargetObject = STANDARD_OBJECTS[targetObjectName];
    const flatObjectMetadata = findFlatEntityByUniversalIdentifier({
      flatEntityMaps: flatObjectMetadataMaps,
      universalIdentifier: standardTargetObject.universalIdentifier,
    });

    if (!isDefined(flatObjectMetadata)) {
      return [];
    }

    const targetFieldUniversalIdentifiers = new Set<string>(
      TARGET_FIELD_NAMES.map(
        (targetFieldName) =>
          standardTargetObject.fields[targetFieldName].universalIdentifier,
      ),
    );
    const { tableName } = getWorkspaceSchemaContextForMigration({
      workspaceId,
      objectMetadata: flatObjectMetadata,
    });

    return Object.values(standardTargetObject.indexes).flatMap(
      ({ universalIdentifier }) => {
        const currentFlatIndexMetadata = findFlatEntityByUniversalIdentifier({
          flatEntityMaps: flatIndexMaps,
          universalIdentifier,
        });

        if (!isDefined(currentFlatIndexMetadata)) {
          return [];
        }

        const orderedFlatIndexFieldMetadatas = [
          ...currentFlatIndexMetadata.flatIndexFieldMetadatas,
        ].sort((a, b) => a.order - b.order);
        const indexedFlatFieldMetadatas = orderedFlatIndexFieldMetadatas
          .map(({ fieldMetadataId }) =>
            findFlatEntityByIdInFlatEntityMaps({
              flatEntityId: fieldMetadataId,
              flatEntityMaps: flatFieldMetadataMaps,
            }),
          )
          .filter(isDefined);
        const targetFlatFieldMetadata =
          indexedFlatFieldMetadatas[indexedFlatFieldMetadatas.length - 1];
        const legacyIndexWhereClause = currentFlatIndexMetadata.isUnique
          ? LIVE_RECORD_WHERE_CLAUSE
          : null;

        if (
          indexedFlatFieldMetadatas.length !==
            orderedFlatIndexFieldMetadatas.length ||
          !isDefined(targetFlatFieldMetadata) ||
          !targetFieldUniversalIdentifiers.has(
            targetFlatFieldMetadata.universalIdentifier,
          ) ||
          currentFlatIndexMetadata.indexWhereClause !== legacyIndexWhereClause
        ) {
          return [];
        }

        const columns = computeFlatIndexFieldColumnNames({
          flatIndexFieldMetadatas: orderedFlatIndexFieldMetadatas,
          flatFieldMetadataMaps,
        });
        const targetIsSetWhereClause = `"${columns[columns.length - 1]}" IS NOT NULL`;
        const indexWhereClause = currentFlatIndexMetadata.isUnique
          ? `${LIVE_RECORD_WHERE_CLAUSE} AND ${targetIsSetWhereClause}`
          : targetIsSetWhereClause;

        return [
          {
            currentFlatIndexMetadata,
            replacementFlatIndexMetadata: {
              ...currentFlatIndexMetadata,
              indexWhereClause,
              name: computeFlatIndexNameOrThrow({
                flatObjectMetadata,
                objectFlatFieldMetadatas: indexedFlatFieldMetadatas,
                indexFields:
                  currentFlatIndexMetadata.universalFlatIndexFieldMetadatas,
                isUnique: currentFlatIndexMetadata.isUnique,
                indexWhereClause,
              }),
            },
            tableName,
            columns,
          },
        ];
      },
    );
  });
