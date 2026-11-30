import { type I18n } from '@lingui/core';
import { Injectable } from '@nestjs/common';

import {
  type EffectiveObjectPermissions,
  type ObjectPermissionAction,
} from 'twenty-shared/application';
import { MUTATION_MAX_MERGE_RECORDS } from 'twenty-shared/constants';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { camelToSnakeCase, isDefined } from 'twenty-shared/utils';
import { canObjectBeManagedByAutomation } from 'twenty-shared/workflow';

import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { type GenerateDescriptorOptions } from 'src/engine/core-modules/tool-provider/interfaces/generate-descriptor-options.type';
import { type ToolProviderContext } from 'src/engine/core-modules/tool-provider/interfaces/tool-provider-context.type';
import { type ToolProvider } from 'src/engine/core-modules/tool-provider/interfaces/tool-provider.interface';
import { getCrudToolLabels } from 'src/engine/core-modules/tool-provider/utils/get-crud-tool-label.util';
import { resolveEffectiveFieldDescription } from 'src/engine/core-modules/tool-provider/utils/resolve-effective-field-description.util';
import { ApplicationTranslationCatalogService } from 'src/engine/metadata-modules/application-translation-catalog/services/application-translation-catalog.service';

import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
import { generateCreateManyRecordInputSchema } from 'src/engine/core-modules/record-crud/utils/generate-create-many-record-input-schema.util';
import { generateCreateRecordInputSchema } from 'src/engine/core-modules/record-crud/utils/generate-create-record-input-schema.util';
import { generateUpdateManyRecordInputSchema } from 'src/engine/core-modules/record-crud/utils/generate-update-many-record-input-schema.util';
import { generateUpdateRecordInputSchema } from 'src/engine/core-modules/record-crud/utils/generate-update-record-input-schema.util';
import { generateBulkDeleteToolInputSchema } from 'src/engine/core-modules/record-crud/json-schemas/bulk-delete-tool.json-schema';
import { DELETE_TOOL_INPUT_SCHEMA } from 'src/engine/core-modules/record-crud/json-schemas/delete-tool.json-schema';
import { FIND_ONE_TOOL_INPUT_SCHEMA } from 'src/engine/core-modules/record-crud/json-schemas/find-one-tool.json-schema';
import { generateFindToolInputSchema } from 'src/engine/core-modules/record-crud/json-schemas/find-tool.json-schema';
import { generateGroupByToolInputSchema } from 'src/engine/core-modules/record-crud/json-schemas/group-by-tool.json-schema';
import { MERGE_MANY_TOOL_INPUT_SCHEMA } from 'src/engine/core-modules/record-crud/json-schemas/merge-many-tool.json-schema';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { buildExplicitObjectPermissionByObjectId } from 'src/engine/core-modules/tool-provider/utils/build-explicit-object-permission-by-object-id.util';
import { getDatabaseCrudToolFlatObjects } from 'src/engine/metadata-modules/ai/ai-agent/utils/get-database-crud-tool-flat-objects.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { RecordPermissionsReadService } from 'src/engine/permissions/record-permissions-read.service';
import { RecordFieldPermissionsReadService } from 'src/engine/permissions/record-field-permissions-read.service';
import { RECORDS_TOOL_WIDGET_NAME, ToolCategory } from 'twenty-shared/ai';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadataOptionMaps } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option-maps.type';
import { resolveFlatFieldMetadataOptions } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/resolve-flat-field-metadata-options.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type RelationTargetObjectMetadataForToolSchema } from 'src/engine/core-modules/record-crud/types/relation-target-object-metadata-for-tool-schema.type';

@Injectable()
export class DatabaseToolProvider implements ToolProvider {
  readonly category = ToolCategory.DATABASE_CRUD;

  constructor(
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
    private readonly recordPermissionsReadService: RecordPermissionsReadService,
    private readonly recordFieldPermissionsReadService: RecordFieldPermissionsReadService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly i18nService: I18nService,
    private readonly applicationTranslationCatalogService: ApplicationTranslationCatalogService,
  ) {}

  async isAvailable(_context: ToolProviderContext): Promise<boolean> {
    return true;
  }

  // Unreachable: database CRUD descriptors are dispatched inline by ToolExecutorService.
  async executeStaticTool(
    toolName: string,
    _args: Record<string, unknown>,
    _context: ToolProviderContext,
  ): Promise<ToolOutput> {
    throw new Error(
      `DatabaseToolProvider does not emit static-kind descriptors (tool: ${toolName})`,
    );
  }

  async generateDescriptors(
    context: ToolProviderContext,
    options?: GenerateDescriptorOptions,
  ): Promise<(ToolIndexEntry | ToolDescriptor)[]> {
    const includeSchemas = options?.includeSchemas ?? true;
    const toolNames = options?.toolNames;
    const descriptors: (ToolIndexEntry | ToolDescriptor)[] = [];

    const {
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
    } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId: context.workspaceId,
          flatMapsKeys: [
            'flatObjectMetadataMaps',
            'flatFieldMetadataMaps',
            'flatFieldMetadataOptionMaps',
          ],
        },
      );

    const principals = isDefined(context.authContext)
      ? await this.principalPermissionsReadService.resolvePermissionsPrincipals(
          {
            authContext: context.authContext,
          },
        )
      : undefined;
    if (!isDefined(principals)) {
      return descriptors;
    }

    const { explicitObjectGrants } = context;
    const requireExplicitObjectGrants = isDefined(explicitObjectGrants);
    const explicitPermissionByObjectId = requireExplicitObjectGrants
      ? buildExplicitObjectPermissionByObjectId({
          explicitObjectGrants,
          flatObjectMetadataMaps,
        })
      : new Map<string, EffectiveObjectPermissions>();

    if (
      requireExplicitObjectGrants &&
      explicitPermissionByObjectId.size === 0
    ) {
      return descriptors;
    }

    const allFlatObjects = getDatabaseCrudToolFlatObjects(
      flatObjectMetadataMaps.byUniversalIdentifier,
    );

    const i18nInstance = this.i18nService.getI18nInstance(
      context.locale ?? SOURCE_LOCALE,
    );

    const resolveFields = includeSchemas
      ? await this.buildFieldsResolver({
          context,
          flatFieldMetadataMaps,
          flatFieldMetadataOptionMaps,
          i18nInstance,
        })
      : () => [];

    const resolveRelationTargets = this.buildRelationTargetsResolver({
      flatObjects: allFlatObjects,
      resolveFields,
      principals,
      isReadExplicitlyGranted: (objectMetadataId) =>
        !requireExplicitObjectGrants ||
        (explicitPermissionByObjectId.get(objectMetadataId)
          ?.canReadObjectRecords ??
          false),
    });

    for (const flatObject of allFlatObjects) {
      const explicitPermission = explicitPermissionByObjectId.get(
        flatObject.id,
      );

      if (requireExplicitObjectGrants && !isDefined(explicitPermission)) {
        continue;
      }

      const isExplicitlyGranted = (objectPermission: ObjectPermissionAction) =>
        !requireExplicitObjectGrants ||
        (explicitPermission?.[objectPermission] ?? false);
      const objectQuestion = { principals, objectMetadataId: flatObject.id };

      const canCreateRecords =
        isExplicitlyGranted('canUpdateObjectRecords') &&
        (await this.recordPermissionsReadService.canAccessSomeRecords({
          ...objectQuestion,
          operationType: 'create',
        }));
      const canReadRecords =
        isExplicitlyGranted('canReadObjectRecords') &&
        (await this.recordPermissionsReadService.canAccessSomeRecords({
          ...objectQuestion,
          operationType: 'read',
        }));
      const canUpdateRecords =
        isExplicitlyGranted('canUpdateObjectRecords') &&
        (await this.recordPermissionsReadService.canAccessSomeRecords({
          ...objectQuestion,
          operationType: 'update',
        }));
      const canSoftDeleteRecords =
        isExplicitlyGranted('canSoftDeleteObjectRecords') &&
        (await this.recordPermissionsReadService.canAccessSomeRecords({
          ...objectQuestion,
          operationType: 'softDelete',
        }));
      const canDestroyRecords =
        isExplicitlyGranted('canDestroyObjectRecords') &&
        (await this.recordPermissionsReadService.canAccessSomeRecords({
          ...objectQuestion,
          operationType: 'destroy',
        }));

      if (
        !canCreateRecords &&
        !canReadRecords &&
        !canUpdateRecords &&
        !canSoftDeleteRecords &&
        !canDestroyRecords
      ) {
        continue;
      }

      const snakePlural = camelToSnakeCase(flatObject.namePlural);
      const snakeSingular = camelToSnakeCase(flatObject.nameSingular);

      if (
        isDefined(toolNames) &&
        !this.hasMatchingTool(toolNames, snakeSingular, snakePlural)
      ) {
        continue;
      }

      const fields = resolveFields(flatObject);

      const objectMetadata = { ...flatObject, fields };

      const [unreadableFieldMetadataIds, nonUpdatableFieldMetadataIds] =
        await Promise.all([
          this.recordFieldPermissionsReadService.findUnreadableFields(
            objectQuestion,
          ),
          this.recordFieldPermissionsReadService.findUneditableFields(
            objectQuestion,
          ),
        ]);
      const canBeManagedByAutomation = canObjectBeManagedByAutomation({
        nameSingular: objectMetadata.nameSingular,
      });

      const shouldIncludeSchema = (name: string) =>
        includeSchemas && (!toolNames || toolNames.has(name));

      // Kept to non-system objects: in direct MCP mode every schema is listed upfront
      const relationTargetObjectMetadataById =
        !flatObject.isSystem &&
        [
          `find_many_${snakePlural}`,
          `group_by_${snakePlural}`,
          `update_many_${snakePlural}`,
          `delete_many_${snakePlural}`,
        ].some(shouldIncludeSchema)
          ? await resolveRelationTargets(fields)
          : undefined;

      if (canReadRecords) {
        descriptors.push({
          name: `find_many_${snakePlural}`,
          ...getCrudToolLabels(
            'find_many',
            flatObject.labelPlural,
            this.i18nService,
            context.locale,
          ),
          description: `Search for ${objectMetadata.labelPlural} records using flexible filtering criteria. Supports exact matches, pattern matching, ranges, and null checks. Use limit/offset for pagination and orderBy for sorting. Filter fields are top-level arguments — pass each field as its own key (e.g. { id: { eq: "record-id" } }; composite fields take their sub-field: { <field>: { <subField>: { ilike: "%ada%" } } }; relations take a filter on the related record's fields, one relation deep: { <relation>: { name: { ilike: "%acme%" } } }); do NOT wrap them in a "filter" object and do NOT place a bare operator like "ilike"/"eq" at the top level. Combine conditions with and/or/not. Returns an array of matching records with their full data, plus a "count" of total matches and a "hasNextPage" flag. When "hasNextPage" is true, more records match than were returned: continue with a higher offset (or increase the limit) before concluding a record is absent or answering count/enumeration questions.`,
          category: ToolCategory.DATABASE_CRUD,
          ...(shouldIncludeSchema(`find_many_${snakePlural}`) && {
            inputSchema: generateFindToolInputSchema({
              objectMetadata,
              unreadableFieldMetadataIds,
              relationTargetObjectMetadataById,
            }),
          }),
          executionRef: {
            kind: 'database_crud',
            objectNameSingular: objectMetadata.nameSingular,
            operation: 'find_many',
          },
          objectName: objectMetadata.nameSingular,
          icon: flatObject.icon ?? undefined,
          operation: 'find_many',
        });

        descriptors.push({
          name: `find_one_${snakeSingular}`,
          ...getCrudToolLabels(
            'find_one',
            flatObject.labelSingular,
            this.i18nService,
            context.locale,
          ),
          description: `Retrieve a single ${objectMetadata.labelSingular} by ID.`,
          category: ToolCategory.DATABASE_CRUD,
          ...(shouldIncludeSchema(`find_one_${snakeSingular}`) && {
            inputSchema: FIND_ONE_TOOL_INPUT_SCHEMA,
          }),
          executionRef: {
            kind: 'database_crud',
            objectNameSingular: objectMetadata.nameSingular,
            operation: 'find_one',
          },
          objectName: objectMetadata.nameSingular,
          icon: flatObject.icon ?? undefined,
          operation: 'find_one',
        });

        const groupByName = `group_by_${snakePlural}`;
        const shouldIncludeGroupBySchema = shouldIncludeSchema(groupByName);
        const groupBySchema = shouldIncludeGroupBySchema
          ? generateGroupByToolInputSchema({
              objectMetadata,
              unreadableFieldMetadataIds,
              relationTargetObjectMetadataById,
            })
          : null;

        if (!shouldIncludeGroupBySchema || isDefined(groupBySchema)) {
          descriptors.push({
            name: groupByName,
            ...getCrudToolLabels(
              'group_by',
              flatObject.labelPlural,
              this.i18nService,
              context.locale,
            ),
            description: `Group ${objectMetadata.labelPlural} records by one or two fields and compute an aggregate (COUNT, SUM, AVG, MIN, MAX, etc.). Use for questions like "how many deals per stage?" or "total revenue by company". Returns groups with dimension values and aggregate results, ordered by the aggregate value.`,
            category: ToolCategory.DATABASE_CRUD,
            ...(isDefined(groupBySchema) && { inputSchema: groupBySchema }),
            executionRef: {
              kind: 'database_crud',
              objectNameSingular: objectMetadata.nameSingular,
              operation: 'group_by',
            },
            objectName: objectMetadata.nameSingular,
            icon: flatObject.icon ?? undefined,
            operation: 'group_by',
          });
        }
      }

      if (canCreateRecords && canBeManagedByAutomation) {
        descriptors.push({
          name: `create_one_${snakeSingular}`,
          ...getCrudToolLabels(
            'create_one',
            flatObject.labelSingular,
            this.i18nService,
            context.locale,
          ),
          description: `Create a new ${objectMetadata.labelSingular} record. Provide all required fields and any optional fields you want to set. The system will automatically handle timestamps and IDs. Returns the created record with all its data.`,
          category: ToolCategory.DATABASE_CRUD,
          ...(shouldIncludeSchema(`create_one_${snakeSingular}`) && {
            inputSchema: generateCreateRecordInputSchema({
              objectMetadata,
              nonUpdatableFieldMetadataIds,
            }),
          }),
          executionRef: {
            kind: 'database_crud',
            objectNameSingular: objectMetadata.nameSingular,
            operation: 'create_one',
          },
          objectName: objectMetadata.nameSingular,
          icon: flatObject.icon ?? undefined,
          operation: 'create_one',
          approval: { template: 'recordCreate' },
        });

        descriptors.push({
          name: `create_many_${snakePlural}`,
          ...getCrudToolLabels(
            'create_many',
            flatObject.labelPlural,
            this.i18nService,
            context.locale,
          ),
          description: `Create multiple ${objectMetadata.labelPlural} records in a single call. Provide an array of records, each containing the required fields. Maximum 20 records per call. Returns the created records.`,
          category: ToolCategory.DATABASE_CRUD,
          ...(shouldIncludeSchema(`create_many_${snakePlural}`) && {
            inputSchema: generateCreateManyRecordInputSchema({
              objectMetadata,
              nonUpdatableFieldMetadataIds,
            }),
          }),
          executionRef: {
            kind: 'database_crud',
            objectNameSingular: objectMetadata.nameSingular,
            operation: 'create_many',
          },
          objectName: objectMetadata.nameSingular,
          icon: flatObject.icon ?? undefined,
          operation: 'create_many',
        });
      }

      if (canUpdateRecords && canBeManagedByAutomation) {
        descriptors.push({
          name: `update_one_${snakeSingular}`,
          ...getCrudToolLabels(
            'update_one',
            flatObject.labelSingular,
            this.i18nService,
            context.locale,
          ),
          description: `Update an existing ${objectMetadata.labelSingular} record. Provide the record ID and only the fields you want to change. Unspecified fields will remain unchanged. Returns the updated record with all current data.`,
          category: ToolCategory.DATABASE_CRUD,
          ...(shouldIncludeSchema(`update_one_${snakeSingular}`) && {
            inputSchema: generateUpdateRecordInputSchema({
              objectMetadata,
              nonUpdatableFieldMetadataIds,
            }),
          }),
          executionRef: {
            kind: 'database_crud',
            objectNameSingular: objectMetadata.nameSingular,
            operation: 'update_one',
          },
          objectName: objectMetadata.nameSingular,
          icon: flatObject.icon ?? undefined,
          operation: 'update_one',
          approval: { template: 'recordUpdate' },
        });

        descriptors.push({
          name: `update_many_${snakePlural}`,
          ...getCrudToolLabels(
            'update_many',
            flatObject.labelPlural,
            this.i18nService,
            context.locale,
          ),
          description: `Apply the SAME field values to all ${objectMetadata.labelPlural} records matching a filter. Use when every matched record gets identical changes (e.g. bulk status change). For records that each have different data to update, use upsert_many_${snakePlural} instead. WARNING: Use specific filters to avoid unintended mass updates. Always verify the filter scope with a find query first.`,
          category: ToolCategory.DATABASE_CRUD,
          ...(shouldIncludeSchema(`update_many_${snakePlural}`) && {
            inputSchema: generateUpdateManyRecordInputSchema({
              objectMetadata,
              unreadableFieldMetadataIds,
              nonUpdatableFieldMetadataIds,
              relationTargetObjectMetadataById,
            }),
          }),
          executionRef: {
            kind: 'database_crud',
            objectNameSingular: objectMetadata.nameSingular,
            operation: 'update_many',
          },
          objectName: objectMetadata.nameSingular,
          icon: flatObject.icon ?? undefined,
          operation: 'update_many',
        });
      }

      if (canCreateRecords && canUpdateRecords && canBeManagedByAutomation) {
        descriptors.push({
          name: `upsert_many_${snakePlural}`,
          ...getCrudToolLabels(
            'upsert_many',
            flatObject.labelPlural,
            this.i18nService,
            context.locale,
          ),
          description: `Insert or update multiple ${objectMetadata.labelPlural} records in a single call, where each record has its own individual data. Use this instead of update_many_${snakePlural} when records need different field values. Existing records are matched by unique fields and updated; records with no match are created. Maximum 20 records per call. Returns the upserted records.`,
          category: ToolCategory.DATABASE_CRUD,
          ...(shouldIncludeSchema(`upsert_many_${snakePlural}`) && {
            inputSchema: generateCreateManyRecordInputSchema({
              objectMetadata,
              nonUpdatableFieldMetadataIds,
            }),
          }),
          executionRef: {
            kind: 'database_crud',
            objectNameSingular: objectMetadata.nameSingular,
            operation: 'upsert_many',
          },
          objectName: objectMetadata.nameSingular,
          icon: flatObject.icon ?? undefined,
          operation: 'upsert_many',
        });
      }

      if (canSoftDeleteRecords && canBeManagedByAutomation) {
        descriptors.push({
          name: `delete_one_${snakeSingular}`,
          ...getCrudToolLabels(
            'delete_one',
            flatObject.labelSingular,
            this.i18nService,
            context.locale,
          ),
          description: `Delete a ${objectMetadata.labelSingular} record by marking it as deleted. The record is hidden from normal queries. This is reversible. Use this to remove records.`,
          category: ToolCategory.DATABASE_CRUD,
          ...(shouldIncludeSchema(`delete_one_${snakeSingular}`) && {
            inputSchema: DELETE_TOOL_INPUT_SCHEMA,
          }),
          executionRef: {
            kind: 'database_crud',
            objectNameSingular: objectMetadata.nameSingular,
            operation: 'delete_one',
          },
          objectName: objectMetadata.nameSingular,
          icon: flatObject.icon ?? undefined,
          operation: 'delete_one',
          approval: { template: 'recordDelete' },
        });

        descriptors.push({
          name: `delete_many_${snakePlural}`,
          ...getCrudToolLabels(
            'delete_many',
            flatObject.labelPlural,
            this.i18nService,
            context.locale,
          ),
          description: `Soft-delete multiple ${objectMetadata.labelPlural} records matching a filter in a single operation. Deleted records are hidden from normal queries and the operation is reversible. WARNING: Use specific filters to avoid unintended mass deletions.`,
          category: ToolCategory.DATABASE_CRUD,
          ...(shouldIncludeSchema(`delete_many_${snakePlural}`) && {
            inputSchema: generateBulkDeleteToolInputSchema({
              objectMetadata,
              unreadableFieldMetadataIds,
              relationTargetObjectMetadataById,
            }),
          }),
          executionRef: {
            kind: 'database_crud',
            objectNameSingular: objectMetadata.nameSingular,
            operation: 'delete_many',
          },
          objectName: objectMetadata.nameSingular,
          icon: flatObject.icon ?? undefined,
          operation: 'delete_many',
        });
      }

      if (
        canUpdateRecords &&
        canDestroyRecords &&
        canBeManagedByAutomation &&
        !flatObject.isSystem
      ) {
        descriptors.push({
          name: `merge_many_${snakePlural}`,
          ...getCrudToolLabels(
            'merge_many',
            flatObject.labelPlural,
            this.i18nService,
            context.locale,
          ),
          description: `Merge 2 to ${MUTATION_MAX_MERGE_RECORDS} duplicate ${objectMetadata.labelPlural} records into one, like the Merge action in the app. The record at conflictPriorityIndex is kept: its empty fields are filled from the other records, its values win on conflicting values, multi-value fields (emails, phones, links, arrays) are combined, and every record linked to the other records (notes, tasks, related records) is moved to it. The other records are then permanently deleted, which cannot be undone. Use this instead of copying fields and deleting a record, which loses the linked records. Call it with dryRun: true first to preview the merged record.`,
          category: ToolCategory.DATABASE_CRUD,
          ...(shouldIncludeSchema(`merge_many_${snakePlural}`) && {
            inputSchema: MERGE_MANY_TOOL_INPUT_SCHEMA,
          }),
          executionRef: {
            kind: 'database_crud',
            objectNameSingular: objectMetadata.nameSingular,
            operation: 'merge_many',
          },
          objectName: objectMetadata.nameSingular,
          icon: flatObject.icon ?? undefined,
          operation: 'merge_many',
        });
      }
    }

    // group_by answers with aggregates, not the recordReferences the records widget links.
    return descriptors.map((descriptor) =>
      descriptor.operation === 'group_by'
        ? descriptor
        : { ...descriptor, widgetName: RECORDS_TOOL_WIDGET_NAME },
    );
  }

  private async buildFieldsResolver({
    context,
    flatFieldMetadataMaps,
    flatFieldMetadataOptionMaps,
    i18nInstance,
  }: {
    context: ToolProviderContext;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
    flatFieldMetadataOptionMaps: FlatFieldMetadataOptionMaps;
    i18nInstance: I18n;
  }): Promise<(flatObject: FlatObjectMetadata) => FlatFieldMetadata[]> {
    const { workspaceCustomApplicationUniversalIdentifier } =
      await this.applicationTranslationCatalogService.getApplicationAuthorIdentifiers(
        {
          workspaceId: context.workspaceId,
          workspaceCustomApplicationId:
            context.authContext?.workspace.workspaceCustomApplicationId,
        },
      );

    return (flatObject) =>
      getFlatFieldsFromFlatObjectMetadata(flatObject, flatFieldMetadataMaps)
        .sort((fieldA, fieldB) => fieldA.name.localeCompare(fieldB.name))
        .map((flatFieldMetadata) => ({
          ...flatFieldMetadata,
          options: resolveFlatFieldMetadataOptions({
            flatFieldMetadata,
            flatFieldMetadataOptionMaps,
          }),
          description: resolveEffectiveFieldDescription({
            flatFieldMetadata,
            locale: context.locale,
            i18nInstance,
            workspaceCustomApplicationUniversalIdentifier,
          }),
        }));
  }

  // Relation filters expose the target's readable fields, so a target is only
  // offered when its records are readable
  private buildRelationTargetsResolver({
    flatObjects,
    resolveFields,
    principals,
    isReadExplicitlyGranted,
  }: {
    flatObjects: FlatObjectMetadata[];
    resolveFields: (flatObject: FlatObjectMetadata) => FlatFieldMetadata[];
    principals: PermissionsPrincipalsWithRolesContext;
    isReadExplicitlyGranted: (objectMetadataId: string) => boolean;
  }): (
    fields: FlatFieldMetadata[],
  ) => Promise<Map<string, RelationTargetObjectMetadataForToolSchema>> {
    const flatObjectById = new Map(
      flatObjects.map((flatObject) => [flatObject.id, flatObject]),
    );
    const relationTargetPromiseById = new Map<
      string,
      Promise<RelationTargetObjectMetadataForToolSchema | undefined>
    >();

    const resolveRelationTarget = async (
      flatObject: FlatObjectMetadata,
    ): Promise<RelationTargetObjectMetadataForToolSchema | undefined> => {
      const objectQuestion = { principals, objectMetadataId: flatObject.id };

      const canReadRecords =
        isReadExplicitlyGranted(flatObject.id) &&
        (await this.recordPermissionsReadService.canAccessSomeRecords({
          ...objectQuestion,
          operationType: 'read',
        }));

      if (!canReadRecords) {
        return undefined;
      }

      return {
        nameSingular: flatObject.nameSingular,
        isSystem: flatObject.isSystem,
        fields: resolveFields(flatObject),
        unreadableFieldMetadataIds:
          await this.recordFieldPermissionsReadService.findUnreadableFields(
            objectQuestion,
          ),
      };
    };

    return async (fields) => {
      const targetObjectMetadataIds = new Set(
        fields
          .filter(isMorphOrRelationFlatFieldMetadata)
          .map((field) => field.relationTargetObjectMetadataId)
          .filter(isDefined),
      );

      const relationTargetEntries = await Promise.all(
        [...targetObjectMetadataIds].map(async (targetObjectMetadataId) => {
          const flatObject = flatObjectById.get(targetObjectMetadataId);

          if (!isDefined(flatObject)) {
            return undefined;
          }

          if (!relationTargetPromiseById.has(targetObjectMetadataId)) {
            relationTargetPromiseById.set(
              targetObjectMetadataId,
              resolveRelationTarget(flatObject),
            );
          }

          const relationTarget = await relationTargetPromiseById.get(
            targetObjectMetadataId,
          );

          return isDefined(relationTarget)
            ? ([targetObjectMetadataId, relationTarget] as const)
            : undefined;
        }),
      );

      return new Map(relationTargetEntries.filter(isDefined));
    };
  }

  private hasMatchingTool(
    toolNames: Set<string>,
    snakeSingular: string,
    snakePlural: string,
  ): boolean {
    return (
      toolNames.has(`find_many_${snakePlural}`) ||
      toolNames.has(`find_one_${snakeSingular}`) ||
      toolNames.has(`group_by_${snakePlural}`) ||
      toolNames.has(`create_one_${snakeSingular}`) ||
      toolNames.has(`create_many_${snakePlural}`) ||
      toolNames.has(`update_one_${snakeSingular}`) ||
      toolNames.has(`update_many_${snakePlural}`) ||
      toolNames.has(`delete_one_${snakeSingular}`) ||
      toolNames.has(`delete_many_${snakePlural}`) ||
      toolNames.has(`upsert_many_${snakePlural}`) ||
      toolNames.has(`merge_many_${snakePlural}`)
    );
  }
}
