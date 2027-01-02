import { type I18n } from '@lingui/core';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  type RecordsPermissionAction,
  type RecordsPermissions,
} from 'twenty-shared/application';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { camelToSnakeCase, isDefined } from 'twenty-shared/utils';
import { canObjectBeManagedByAutomation } from 'twenty-shared/workflow';
import { type AggregateOperations } from 'twenty-shared/types';
import { Repository } from 'typeorm';

import { type ObjectRecordGroupBy } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { CreateManyRecordsService } from 'src/engine/core-modules/record-crud/services/create-many-records.service';
import { CreateRecordService } from 'src/engine/core-modules/record-crud/services/create-record.service';
import { DeleteManyRecordsService } from 'src/engine/core-modules/record-crud/services/delete-many-records.service';
import { DestroyManyRecordsService } from 'src/engine/core-modules/record-crud/services/destroy-many-records.service';
import { RestoreManyRecordsService } from 'src/engine/core-modules/record-crud/services/restore-many-records.service';
import { DeleteRecordService } from 'src/engine/core-modules/record-crud/services/delete-record.service';
import { FindRecordsService } from 'src/engine/core-modules/record-crud/services/find-records.service';
import { GroupByRecordsService } from 'src/engine/core-modules/record-crud/services/group-by-records.service';
import { MergeManyRecordsService } from 'src/engine/core-modules/record-crud/services/merge-many-records.service';
import { UpdateManyRecordsService } from 'src/engine/core-modules/record-crud/services/update-many-records.service';
import { UpdateRecordService } from 'src/engine/core-modules/record-crud/services/update-record.service';
import { UpsertManyRecordsService } from 'src/engine/core-modules/record-crud/services/upsert-many-records.service';
import { type FindRecordsParams } from 'src/engine/core-modules/record-crud/types/find-records-params.type';
import { RecordFilesResolverService } from 'src/engine/core-modules/tool-provider/services/record-files-resolver.service';
import { buildRequiredToolAuthContext } from 'src/engine/core-modules/tool-provider/utils/build-required-tool-auth-context.util';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { DATABASE_CRUD_TOOL_SPECS } from 'src/engine/core-modules/tool-provider/constants/database-crud-tool-specs.constant';
import { type GenerateDescriptorOptions } from 'src/engine/core-modules/tool-provider/interfaces/generate-descriptor-options.type';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import {
  type ToolProvider,
  type ToolProviderExecuteArgs,
} from 'src/engine/core-modules/tool-provider/interfaces/tool-provider.interface';
import { getCrudToolLabels } from 'src/engine/core-modules/tool-provider/utils/get-crud-tool-label.util';
import { resolveEffectiveFieldDescription } from 'src/engine/core-modules/tool-provider/utils/resolve-effective-field-description.util';
import { ApplicationTranslationCatalogService } from 'src/engine/metadata-modules/application-translation-catalog/services/application-translation-catalog.service';

import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
import { getFieldMetadataIdsNotUpdatableByAutomation } from 'src/engine/core-modules/record-crud/utils/get-field-metadata-ids-not-updatable-by-automation.util';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { buildDatabaseCrudToolName } from 'src/engine/core-modules/tool-provider/utils/build-database-crud-tool-name.util';
import { buildExplicitObjectPermissionByObjectId } from 'src/engine/core-modules/tool-provider/utils/build-explicit-object-permission-by-object-id.util';
import { getDatabaseCrudToolFlatObjects } from 'src/engine/core-modules/tool-provider/utils/get-database-crud-tool-flat-objects.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { RecordPermissionsReadService } from 'src/engine/permissions/record-permissions-read.service';
import { RecordFieldPermissionsReadService } from 'src/engine/permissions/record-field-permissions-read.service';
import { type DatabaseCrudOperation, ToolCategory } from 'twenty-shared/ai';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadataOptionMaps } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option-maps.type';
import { resolveFlatFieldMetadataOptions } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/resolve-flat-field-metadata-options.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type RelationTargetObjectMetadataById } from 'src/engine/core-modules/record-crud/types/relation-target-object-metadata-for-tool-schema.type';

const DATABASE_CRUD_TOOL_SPEC_ENTRIES = Object.entries(
  DATABASE_CRUD_TOOL_SPECS,
);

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
    private readonly findRecordsService: FindRecordsService,
    private readonly groupByRecordsService: GroupByRecordsService,
    private readonly createRecordService: CreateRecordService,
    private readonly createManyRecordsService: CreateManyRecordsService,
    private readonly updateRecordService: UpdateRecordService,
    private readonly updateManyRecordsService: UpdateManyRecordsService,
    private readonly upsertManyRecordsService: UpsertManyRecordsService,
    private readonly deleteRecordService: DeleteRecordService,
    private readonly deleteManyRecordsService: DeleteManyRecordsService,
    private readonly restoreManyRecordsService: RestoreManyRecordsService,
    private readonly destroyManyRecordsService: DestroyManyRecordsService,
    private readonly mergeManyRecordsService: MergeManyRecordsService,
    private readonly recordFilesResolverService: RecordFilesResolverService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  async isAvailable(_context: ToolContext): Promise<boolean> {
    return true;
  }

  async execute({
    descriptor: { name, executionRef },
    args,
    context,
  }: ToolProviderExecuteArgs): Promise<ToolOutput> {
    if (executionRef.kind !== 'database_crud') {
      throw new Error(`Expected a database CRUD ref (tool: ${name})`);
    }

    const callerAuthContext =
      context.authContext ??
      (await buildRequiredToolAuthContext({
        context,
        userRepository: this.userRepository,
        workspaceCacheService: this.workspaceCacheService,
      }));
    const authContext = isUserAuthContext(callerAuthContext)
      ? { ...callerAuthContext, actorSource: context.actorMetadata?.source }
      : callerAuthContext;

    switch (executionRef.operation) {
      case 'find_many': {
        const { limit, offset, orderBy, select, filter } = args;

        return this.findRecordsService.execute({
          objectName: executionRef.objectNameSingular,
          filter: filter as FindRecordsParams['filter'],
          orderBy: orderBy as FindRecordsParams['orderBy'],
          limit: limit as number | undefined,
          offset: offset as number | undefined,
          select: select as string[],
          shouldBuildEffectiveSelectFields: true,
          authContext,
        });
      }

      case 'find_one': {
        const { select, id } = args;

        return this.findRecordsService.execute({
          objectName: executionRef.objectNameSingular,
          filter: { id: { eq: id } },
          limit: 1,
          select: select as string[],
          shouldBuildEffectiveSelectFields: isDefined(select),
          authContext,
        });
      }

      case 'create_one': {
        const { records, notes } =
          await this.recordFilesResolverService.resolveRecordsInput({
            objectNameSingular: executionRef.objectNameSingular,
            records: [args],
            workspaceId: context.workspaceId,
          });

        const output = await this.createRecordService.execute({
          objectName: executionRef.objectNameSingular,
          objectRecord: records[0],
          authContext,
          createdBy: context.actorMetadata,
          slimResponse: true,
        });

        return this.appendFileResolutionNotes(output, notes);
      }

      case 'create_many': {
        const { records, notes } =
          await this.recordFilesResolverService.resolveRecordsInput({
            objectNameSingular: executionRef.objectNameSingular,
            records: args.records as Record<string, unknown>[],
            workspaceId: context.workspaceId,
          });

        const output = await this.createManyRecordsService.execute({
          objectName: executionRef.objectNameSingular,
          objectRecords: records,
          authContext,
          createdBy: context.actorMetadata,
          slimResponse: true,
        });

        return this.appendFileResolutionNotes(output, notes);
      }

      case 'update_one': {
        const { id, ...fields } = args;
        const objectRecord = Object.fromEntries(
          Object.entries(fields).filter(([, value]) => value !== undefined),
        );

        const { records, notes } =
          await this.recordFilesResolverService.resolveRecordsInput({
            objectNameSingular: executionRef.objectNameSingular,
            records: [objectRecord],
            workspaceId: context.workspaceId,
          });

        const output = await this.updateRecordService.execute({
          objectName: executionRef.objectNameSingular,
          objectRecordId: id as string,
          objectRecord: records[0],
          authContext,
          slimResponse: true,
        });

        return this.appendFileResolutionNotes(output, notes);
      }

      case 'update_many':
        return this.updateManyRecordsService.execute({
          objectName: executionRef.objectNameSingular,
          filter: args.filter as Record<string, unknown>,
          data: args.data as Record<string, unknown>,
          authContext,
          slimResponse: true,
        });

      case 'upsert_many': {
        const { records, notes } =
          await this.recordFilesResolverService.resolveRecordsInput({
            objectNameSingular: executionRef.objectNameSingular,
            records: args.records as Record<string, unknown>[],
            workspaceId: context.workspaceId,
          });

        const output = await this.upsertManyRecordsService.execute({
          objectName: executionRef.objectNameSingular,
          objectRecords: records,
          authContext,
          createdBy: context.actorMetadata,
          slimResponse: true,
        });

        return this.appendFileResolutionNotes(output, notes);
      }

      case 'delete_one':
        return this.deleteRecordService.execute({
          objectName: executionRef.objectNameSingular,
          objectRecordId: args.id as string,
          authContext,
          soft: true,
        });

      case 'delete_many':
        return this.deleteManyRecordsService.execute({
          objectName: executionRef.objectNameSingular,
          filter: args.filter as Record<string, unknown>,
          authContext,
        });

      case 'restore_many':
        return this.restoreManyRecordsService.execute({
          objectName: executionRef.objectNameSingular,
          filter: args.filter as Record<string, unknown>,
          authContext,
        });

      case 'destroy_many':
        return this.destroyManyRecordsService.execute({
          objectName: executionRef.objectNameSingular,
          filter: args.filter as Record<string, unknown>,
          authContext,
        });

      case 'merge_many':
        return this.mergeManyRecordsService.execute({
          objectName: executionRef.objectNameSingular,
          ids: args.ids as string[],
          conflictPriorityIndex: args.conflictPriorityIndex as number,
          dryRun: args.dryRun as boolean | undefined,
          authContext,
        });

      case 'group_by': {
        const {
          groupBy,
          aggregateOperation,
          aggregateFieldName,
          limit: groupByLimit,
          orderBy: groupByOrderBy,
          filter: groupByFilter,
        } = args;

        return this.groupByRecordsService.execute({
          objectName: executionRef.objectNameSingular,
          groupBy: groupBy as ObjectRecordGroupBy,
          aggregateOperation: aggregateOperation as
            | keyof typeof AggregateOperations
            | undefined,
          aggregateFieldName: aggregateFieldName as string | undefined,
          limit: groupByLimit as number | undefined,
          orderBy: groupByOrderBy as 'ASC' | 'DESC' | undefined,
          filter: groupByFilter as Record<string, unknown> | undefined,
          authContext,
        });
      }
    }
  }

  private appendFileResolutionNotes(
    output: ToolOutput,
    notes: string[],
  ): ToolOutput {
    if (notes.length === 0) {
      return output;
    }

    return {
      ...output,
      message: `${output.message} ${notes.join(' ')}`,
    };
  }

  async generateDescriptors(
    context: ToolContext,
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
      : new Map<string, RecordsPermissions>();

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
      principals,
      isReadExplicitlyGranted: (objectMetadataId) =>
        !requireExplicitObjectGrants ||
        (explicitPermissionByObjectId.get(objectMetadataId)
          ?.canReadAllRecords ??
          false),
    });

    for (const flatObject of allFlatObjects) {
      const explicitPermission = explicitPermissionByObjectId.get(
        flatObject.id,
      );

      if (requireExplicitObjectGrants && !isDefined(explicitPermission)) {
        continue;
      }

      const isExplicitlyGranted = (action: RecordsPermissionAction) =>
        !requireExplicitObjectGrants || (explicitPermission?.[action] ?? false);
      const objectQuestion = { principals, objectMetadataId: flatObject.id };

      const canCreateRecords =
        isExplicitlyGranted('canCreateAllRecords') &&
        (await this.recordPermissionsReadService.canAccessSomeRecords({
          ...objectQuestion,
          operationType: 'create',
        }));
      const canReadRecords =
        isExplicitlyGranted('canReadAllRecords') &&
        (await this.recordPermissionsReadService.canAccessSomeRecords({
          ...objectQuestion,
          operationType: 'read',
        }));
      const canUpdateRecords =
        isExplicitlyGranted('canUpdateAllRecords') &&
        (await this.recordPermissionsReadService.canAccessSomeRecords({
          ...objectQuestion,
          operationType: 'update',
        }));
      const canSoftDeleteRecords =
        isExplicitlyGranted('canSoftDeleteAllRecords') &&
        (await this.recordPermissionsReadService.canAccessSomeRecords({
          ...objectQuestion,
          operationType: 'softDelete',
        }));
      const canDestroyRecords =
        isExplicitlyGranted('canDestroyAllRecords') &&
        (await this.recordPermissionsReadService.canAccessSomeRecords({
          ...objectQuestion,
          operationType: 'destroy',
        }));

      const fieldMetadataIdsNotUpdatableByAutomation =
        getFieldMetadataIdsNotUpdatableByAutomation({
          flatObjectMetadata: flatObject,
          flatFieldMetadataMaps,
        });

      const objectAccess = {
        canCreateRecords,
        canReadRecords,
        canUpdateRecords,
        canSoftDeleteRecords,
        canDestroyRecords,
        canBeManagedByAutomation: canObjectBeManagedByAutomation({
          nameSingular: flatObject.nameSingular,
        }),
        canUpdateThroughAutomation:
          fieldMetadataIdsNotUpdatableByAutomation.length <
          flatObject.fieldIds.length,
        isSystem: flatObject.isSystem,
      };
      const snakePlural = camelToSnakeCase(flatObject.namePlural);
      const availableTools = DATABASE_CRUD_TOOL_SPEC_ENTRIES.filter(
        ([, spec]) => spec.isAvailable(objectAccess),
      )
        .map(([operation, spec]) => ({
          operation: operation as DatabaseCrudOperation,
          spec,
          name: buildDatabaseCrudToolName({
            operation: operation as DatabaseCrudOperation,
            nameSingular: flatObject.nameSingular,
            namePlural: flatObject.namePlural,
          }),
        }))
        .filter(({ name }) => !isDefined(toolNames) || toolNames.has(name));

      if (availableTools.length === 0) {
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
      const nonUpdatableByAutomationFieldMetadataIds = new Set([
        ...nonUpdatableFieldMetadataIds,
        ...fieldMetadataIdsNotUpdatableByAutomation,
      ]);

      const relationTargetObjectMetadataById = availableTools.some(
        ({ spec }) => includeSchemas && spec.shouldResolveRelationTargets,
      )
        ? await resolveRelationTargets(fields)
        : undefined;

      for (const { operation, spec, name } of availableTools) {
        const inputSchema = includeSchemas
          ? spec.buildInputSchema({
              objectMetadata,
              unreadableFieldMetadataIds,
              nonUpdatableFieldMetadataIds:
                nonUpdatableByAutomationFieldMetadataIds,
              relationTargetObjectMetadataById:
                spec.shouldResolveRelationTargets
                  ? relationTargetObjectMetadataById
                  : undefined,
            })
          : undefined;

        if (inputSchema === null) {
          continue;
        }

        descriptors.push({
          name,
          ...getCrudToolLabels({
            verb: spec.verb,
            objectLabel: spec.isPlural
              ? flatObject.labelPlural
              : flatObject.labelSingular,
            i18nService: this.i18nService,
            locale: context.locale,
          }),
          description: spec.buildDescription({
            labelSingular: flatObject.labelSingular,
            labelPlural: flatObject.labelPlural,
            snakePlural,
          }),
          category: ToolCategory.DATABASE_CRUD,
          ...(isDefined(inputSchema) && { inputSchema }),
          executionRef: {
            kind: 'database_crud',
            objectNameSingular: flatObject.nameSingular,
            operation,
          },
          objectName: flatObject.nameSingular,
          icon: flatObject.icon ?? undefined,
          operation,
          ...(isDefined(spec.approval) && { approval: spec.approval }),
          ...(spec.isReadOnly && { isReadOnly: true }),
          ...(spec.isDestructive && { isDestructive: true }),
        });
      }
    }

    return descriptors;
  }

  private async buildFieldsResolver({
    context,
    flatFieldMetadataMaps,
    flatFieldMetadataOptionMaps,
    i18nInstance,
  }: {
    context: ToolContext;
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

  // Relation filters expose the target's fields, so only targets the role can read are offered
  private buildRelationTargetsResolver({
    flatObjects,
    principals,
    isReadExplicitlyGranted,
  }: {
    flatObjects: FlatObjectMetadata[];
    principals: PermissionsPrincipalsWithRolesContext;
    isReadExplicitlyGranted: (objectMetadataId: string) => boolean;
  }): (
    fields: FlatFieldMetadata[],
  ) => Promise<RelationTargetObjectMetadataById> {
    const flatObjectById = new Map(
      flatObjects.map((flatObject) => [flatObject.id, flatObject]),
    );

    return async (fields) => {
      const targetFlatObjects = new Set(
        fields
          .filter(isMorphOrRelationFlatFieldMetadata)
          .map((field) =>
            flatObjectById.get(field.relationTargetObjectMetadataId),
          )
          .filter(isDefined)
          .filter((flatObject) => isReadExplicitlyGranted(flatObject.id)),
      );

      const relationTargetEntries = await Promise.all(
        [...targetFlatObjects].map(async (flatObject) => {
          const canReadRecords =
            await this.recordPermissionsReadService.canAccessSomeRecords({
              principals,
              objectMetadataId: flatObject.id,
              operationType: 'read',
            });

          if (!canReadRecords) {
            return undefined;
          }

          return [
            flatObject.id,
            {
              nameSingular: flatObject.nameSingular,
              isSystem: flatObject.isSystem,
              findManyToolName: buildDatabaseCrudToolName({
                operation: 'find_many',
                nameSingular: flatObject.nameSingular,
                namePlural: flatObject.namePlural,
              }),
            },
          ] as const;
        }),
      );

      return new Map(relationTargetEntries.filter(isDefined));
    };
  }
}
