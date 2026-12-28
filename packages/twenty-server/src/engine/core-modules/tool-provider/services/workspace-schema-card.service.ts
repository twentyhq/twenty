import { Injectable } from '@nestjs/common';

import { ToolCategory } from 'twenty-shared/ai';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import {
  isDefined,
  shouldExcludeFieldFromAgentToolSchema,
} from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getFieldOptionValues } from 'src/engine/core-modules/record-crud/utils/get-field-option-values.util';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { type WorkspaceSchemaField } from 'src/engine/core-modules/tool-provider/types/workspace-schema-field.type';
import { type WorkspaceSchemaObject } from 'src/engine/core-modules/tool-provider/types/workspace-schema-object.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { resolveFlatFieldMetadataOptions } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/resolve-flat-field-metadata-options.util';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { RecordFieldPermissionsReadService } from 'src/engine/permissions/record-field-permissions-read.service';

@Injectable()
export class WorkspaceSchemaCardService {
  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
    private readonly recordFieldPermissionsReadService: RecordFieldPermissionsReadService,
  ) {}

  // Objects come from the catalog's find tools, so the schema matches what the record tools can read
  async findQueryableObjects({
    workspaceId,
    authContext,
    toolCatalog,
  }: {
    workspaceId: string;
    authContext?: WorkspaceAuthContext;
    toolCatalog: ToolIndexEntry[];
  }): Promise<WorkspaceSchemaObject[]> {
    const readableObjectNames = new Set(
      toolCatalog
        .filter(
          (entry) =>
            entry.category === ToolCategory.DATABASE_CRUD &&
            entry.operation === 'find_many',
        )
        .map((entry) => entry.objectName)
        .filter(isDefined),
    );

    if (readableObjectNames.size === 0 || !isDefined(authContext)) {
      return [];
    }

    const principals =
      await this.principalPermissionsReadService.resolvePermissionsPrincipals({
        authContext,
      });

    if (!isDefined(principals)) {
      return [];
    }

    const {
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
    } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatObjectMetadataMaps',
            'flatFieldMetadataMaps',
            'flatFieldMetadataOptionMaps',
          ],
        },
      );

    const flatObjects = Object.values(
      flatObjectMetadataMaps.byUniversalIdentifier,
    ).filter(isDefined);
    const flatObjectById = new Map(
      flatObjects.map((flatObject) => [flatObject.id, flatObject]),
    );

    // Describe link records once on the system object instead of repeating each inverse.
    const isOneToManyToSystemObject = (flatField: FlatFieldMetadata) =>
      isMorphOrRelationFlatFieldMetadata(flatField) &&
      flatField.settings?.relationType === RelationType.ONE_TO_MANY &&
      isDefined(flatField.relationTargetObjectMetadataId) &&
      (flatObjectById.get(flatField.relationTargetObjectMetadataId)?.isSystem ??
        false);

    return Promise.all(
      flatObjects
        .filter((flatObject) =>
          readableObjectNames.has(flatObject.nameSingular),
        )
        .map(async (flatObject): Promise<WorkspaceSchemaObject> => {
          const schemaObject = {
            nameSingular: flatObject.nameSingular,
            labelPlural: flatObject.labelPlural,
            isSystem: flatObject.isSystem,
          };

          const objectFields = getFlatFieldsFromFlatObjectMetadata(
            flatObject,
            flatFieldMetadataMaps,
          );

          if (
            flatObject.isSystem &&
            !objectFields.some(
              (field) => field.type === FieldMetadataType.MORPH_RELATION,
            )
          ) {
            return { ...schemaObject, fields: [] };
          }

          const unreadableFieldMetadataIds =
            await this.recordFieldPermissionsReadService.findUnreadableFields({
              principals,
              objectMetadataId: flatObject.id,
            });

          const flatFields = objectFields
            .filter((flatField) => {
              if (unreadableFieldMetadataIds.has(flatField.id)) {
                return false;
              }

              if (flatObject.isSystem) {
                if (
                  !flatField.isActive ||
                  !isMorphOrRelationFlatFieldMetadata(flatField) ||
                  flatField.settings?.relationType !== RelationType.MANY_TO_ONE
                ) {
                  return false;
                }

                const target = flatObjectById.get(
                  flatField.relationTargetObjectMetadataId,
                );

                return (
                  isDefined(target) &&
                  readableObjectNames.has(target.nameSingular)
                );
              }

              return (
                !shouldExcludeFieldFromAgentToolSchema({
                  fieldName: flatField.name,
                  isSystem: flatField.isSystem,
                }) && !isOneToManyToSystemObject(flatField)
              );
            })
            .sort((fieldA, fieldB) =>
              fieldA.name.localeCompare(fieldB.name, 'en'),
            );

          const fields = flatFields.map((flatField): WorkspaceSchemaField => {
            if (isMorphOrRelationFlatFieldMetadata(flatField)) {
              return {
                name: flatField.name,
                type: flatField.type,
                relationTargetObjectName: isDefined(
                  flatField.relationTargetObjectMetadataId,
                )
                  ? flatObjectById.get(flatField.relationTargetObjectMetadataId)
                      ?.nameSingular
                  : undefined,
                isToMany:
                  flatField.settings?.relationType === RelationType.ONE_TO_MANY,
              };
            }

            return {
              name: flatField.name,
              type: flatField.type,
              optionValues: getFieldOptionValues({
                options: resolveFlatFieldMetadataOptions({
                  flatFieldMetadata: flatField,
                  flatFieldMetadataOptionMaps,
                }),
              }),
            };
          });

          return {
            ...schemaObject,
            labelIdentifierFieldName: flatFields.find(
              (flatField) =>
                flatField.id === flatObject.labelIdentifierFieldMetadataId,
            )?.name,
            fields,
          };
        }),
    );
  }
}
