import { type I18n } from '@lingui/core';
import { Injectable } from '@nestjs/common';

import {
  type EffectiveObjectPermissions,
  type ObjectPermissionAction,
} from 'twenty-shared/application';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { camelToSnakeCase, isDefined } from 'twenty-shared/utils';
import { canObjectBeManagedByAutomation } from 'twenty-shared/workflow';

import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { DATABASE_CRUD_TOOL_SPECS } from 'src/engine/core-modules/tool-provider/constants/database-crud-tool-specs.constant';
import { type GenerateDescriptorOptions } from 'src/engine/core-modules/tool-provider/interfaces/generate-descriptor-options.type';
import { type ToolProviderContext } from 'src/engine/core-modules/tool-provider/interfaces/tool-provider-context.type';
import { type ToolProvider } from 'src/engine/core-modules/tool-provider/interfaces/tool-provider.interface';
import { getCrudToolLabels } from 'src/engine/core-modules/tool-provider/utils/get-crud-tool-label.util';
import { resolveEffectiveFieldDescription } from 'src/engine/core-modules/tool-provider/utils/resolve-effective-field-description.util';
import { ApplicationTranslationCatalogService } from 'src/engine/metadata-modules/application-translation-catalog/services/application-translation-catalog.service';

import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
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
import { type DatabaseCrudOperation, ToolCategory } from 'twenty-shared/ai';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadataOptionMaps } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option-maps.type';
import { resolveFlatFieldMetadataOptions } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/resolve-flat-field-metadata-options.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type RelationTargetObjectMetadataById } from 'src/engine/core-modules/record-crud/types/relation-target-object-metadata-for-tool-schema.type';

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

      const objectAccess = {
        canCreateRecords,
        canReadRecords,
        canUpdateRecords,
        canSoftDeleteRecords,
        canDestroyRecords,
        canBeManagedByAutomation: canObjectBeManagedByAutomation({
          nameSingular: flatObject.nameSingular,
        }),
        isSystem: flatObject.isSystem,
      };
      const snakePlural = camelToSnakeCase(flatObject.namePlural);
      const snakeSingular = camelToSnakeCase(flatObject.nameSingular);
      const availableTools = Object.entries(DATABASE_CRUD_TOOL_SPECS)
        .filter(([, spec]) => spec.isAvailable(objectAccess))
        .map(([operation, spec]) => ({
          operation: operation as DatabaseCrudOperation,
          spec,
          name: `${operation}_${spec.isPlural ? snakePlural : snakeSingular}`,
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

      const relationTargetObjectMetadataById = availableTools.some(
        ({ spec }) => includeSchemas && spec.usesRelationTargets,
      )
        ? await resolveRelationTargets(fields)
        : undefined;

      for (const { operation, spec, name } of availableTools) {
        const inputSchema = includeSchemas
          ? spec.buildInputSchema({
              objectMetadata,
              unreadableFieldMetadataIds,
              nonUpdatableFieldMetadataIds,
              relationTargetObjectMetadataById: spec.usesRelationTargets
                ? relationTargetObjectMetadataById
                : undefined,
            })
          : undefined;

        if (inputSchema === null) {
          continue;
        }

        descriptors.push({
          name,
          ...getCrudToolLabels(
            spec.verb,
            spec.isPlural ? flatObject.labelPlural : flatObject.labelSingular,
            this.i18nService,
            context.locale,
          ),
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
          ...(isDefined(spec.widgetName) && { widgetName: spec.widgetName }),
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

  // Relation filters expose the target's fields, so only targets the role can read are offered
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
          const objectQuestion = {
            principals,
            objectMetadataId: flatObject.id,
          };
          const [canReadRecords, unreadableFieldMetadataIds] =
            await Promise.all([
              this.recordPermissionsReadService.canAccessSomeRecords({
                ...objectQuestion,
                operationType: 'read',
              }),
              this.recordFieldPermissionsReadService.findUnreadableFields(
                objectQuestion,
              ),
            ]);

          if (!canReadRecords) {
            return undefined;
          }

          return [
            flatObject.id,
            {
              nameSingular: flatObject.nameSingular,
              isSystem: flatObject.isSystem,
              fields: resolveFields(flatObject),
              unreadableFieldMetadataIds,
            },
          ] as const;
        }),
      );

      return new Map(relationTargetEntries.filter(isDefined));
    };
  }
}
