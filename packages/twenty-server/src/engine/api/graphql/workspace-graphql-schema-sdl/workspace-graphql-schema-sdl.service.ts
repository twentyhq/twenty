import { Inject, Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { buildSchema, type GraphQLSchema, printSchema } from 'graphql';
import { isDefined } from 'twenty-shared/utils';

import { CORE_WORKFLOW_APP_OPERATIONS_SDL_APPENDER } from 'src/engine/api/graphql/workspace-graphql-schema-sdl/core-workflow-app-operations-sdl.constants';
import { type CoreWorkflowAppOperationsSdlAppender } from 'src/engine/api/graphql/workspace-graphql-schema-sdl/types/core-workflow-app-operations-sdl-appender.type';
import { computeApplicationSchemaScopeFlatEntityIds } from 'src/engine/api/graphql/workspace-graphql-schema-sdl/utils/compute-application-schema-scope-flat-entity-ids.util';
import { getSchemaScopeApplicationId } from 'src/engine/api/graphql/workspace-graphql-schema-sdl/utils/get-schema-scope-application-id.util';
import { type SchemaGenerationContext } from 'src/engine/api/graphql/workspace-schema-builder/types/schema-generation-context.type';
import { WorkspaceGraphQLSchemaGenerator } from 'src/engine/api/graphql/workspace-schema-builder/workspace-graphql-schema.factory';
import { FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import {
  FlatEntityMapsException,
  FlatEntityMapsExceptionCode,
} from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { getSubFlatEntityByIdsMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/get-sub-flat-entity-by-ids-maps-or-throw.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { SCHEMA_SDL_CACHE_DEPENDENCIES } from 'src/engine/api/graphql/workspace-graphql-schema-sdl/constants/schema-sdl-cache-dependencies.constant';
import { WorkspaceCacheStorageService } from 'src/engine/workspace-cache-storage/workspace-cache-storage.service';
import { combineCacheHashes } from 'src/engine/workspace-cache/utils/combine-cache-hashes.util';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';

export type WorkspaceGraphqlSchemaSDLResult = {
  sdl: string;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  flatIndexMaps: FlatEntityMaps<FlatIndexMetadata>;
};

const MAX_CACHED_SCHEMAS = 50;

@Injectable()
export class WorkspaceGraphqlSchemaSDLService {
  private readonly cachedSchemas = new Map<
    string,
    { metadataCacheHash: string; schema: Promise<GraphQLSchema | null> }
  >();

  constructor(
    private readonly workspaceGraphQLSchemaGenerator: WorkspaceGraphQLSchemaGenerator,
    private readonly workspaceCacheStorageService: WorkspaceCacheStorageService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    @Inject(CORE_WORKFLOW_APP_OPERATIONS_SDL_APPENDER)
    private readonly appendCoreWorkflowAppOperationsToSdl: CoreWorkflowAppOperationsSdlAppender,
  ) {}

  async getOrComputeSchema({
    workspace,
    applicationId,
  }: {
    workspace: FlatWorkspace;
    applicationId?: string;
  }): Promise<GraphQLSchema | null> {
    const { hashes } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMapsWithHashes(
        {
          workspaceId: workspace.id,
          flatMapsKeys: [...SCHEMA_SDL_CACHE_DEPENDENCIES],
        },
      );
    const metadataCacheHash = combineCacheHashes(
      hashes,
      SCHEMA_SDL_CACHE_DEPENDENCIES,
    );
    const cacheKey = `${workspace.id}:${applicationId ?? ''}`;
    const cachedSchema = this.cachedSchemas.get(cacheKey);

    if (cachedSchema?.metadataCacheHash === metadataCacheHash) {
      return cachedSchema.schema;
    }

    // Caching the promise makes concurrent requests share one build
    const schema = this.getOrComputeSchemaSDL(workspace, applicationId).then(
      (schemaSDLResult) =>
        isDefined(schemaSDLResult)
          ? buildSchema(schemaSDLResult.sdl, { noLocation: true })
          : null,
    );

    // Map keeps insertion order, so re-inserting makes the first key the least recently built
    this.cachedSchemas.delete(cacheKey);
    this.cachedSchemas.set(cacheKey, { metadataCacheHash, schema });

    if (this.cachedSchemas.size > MAX_CACHED_SCHEMAS) {
      this.cachedSchemas.delete(this.cachedSchemas.keys().next().value ?? '');
    }

    schema.catch(() => this.cachedSchemas.delete(cacheKey));

    return schema;
  }

  async getOrComputeSchemaSDL(
    workspace: FlatWorkspace,
    applicationId?: string,
  ): Promise<WorkspaceGraphqlSchemaSDLResult | null> {
    if (!isNonEmptyString(workspace.databaseSchema)) {
      return null;
    }

    const {
      data: {
        flatObjectMetadataMaps: allFlatObjectMetadataMaps,
        flatFieldMetadataMaps: allFlatFieldMetadataMaps,
        flatIndexMaps: allFlatIndexMaps,
        flatFieldMetadataOptionMaps,
        flatApplicationMaps,
      },
      hashes,
    } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMapsWithHashes(
        {
          workspaceId: workspace.id,
          flatMapsKeys: [...SCHEMA_SDL_CACHE_DEPENDENCIES],
        },
      );

    if (!isDefined(allFlatObjectMetadataMaps)) {
      throw new FlatEntityMapsException(
        'Object metadata collection not found',
        FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
      );
    }

    if (!isDefined(allFlatFieldMetadataMaps)) {
      throw new FlatEntityMapsException(
        'Field metadata collection not found',
        FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
      );
    }

    if (!isDefined(flatFieldMetadataOptionMaps)) {
      throw new FlatEntityMapsException(
        'Field metadata option collection not found',
        FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
      );
    }

    let flatObjectMetadataMaps = allFlatObjectMetadataMaps;
    let flatFieldMetadataMaps = allFlatFieldMetadataMaps;
    let flatIndexMaps = allFlatIndexMaps;

    const scopeApplicationId = getSchemaScopeApplicationId({
      applicationId,
      flatApplicationMaps,
      workspaceCustomApplicationId: workspace.workspaceCustomApplicationId,
    });

    if (isDefined(scopeApplicationId)) {
      const twentyStandardApplicationId =
        flatApplicationMaps?.idByUniversalIdentifier[
          TWENTY_STANDARD_APPLICATION.universalIdentifier
        ];

      const {
        flatObjectMetadataIds,
        flatFieldMetadataIds,
        flatIndexMetadataIds,
      } = computeApplicationSchemaScopeFlatEntityIds({
        applicationId: scopeApplicationId,
        twentyStandardApplicationId,
        flatObjectMetadataMaps: allFlatObjectMetadataMaps,
        flatFieldMetadataMaps: allFlatFieldMetadataMaps,
        flatIndexMaps: allFlatIndexMaps,
      });

      flatObjectMetadataMaps = getSubFlatEntityByIdsMapsOrThrow({
        flatEntityIds: flatObjectMetadataIds,
        flatEntityMaps: allFlatObjectMetadataMaps,
      });
      flatFieldMetadataMaps = getSubFlatEntityByIdsMapsOrThrow({
        flatEntityIds: flatFieldMetadataIds,
        flatEntityMaps: allFlatFieldMetadataMaps,
      });

      flatObjectMetadataMaps =
        this.reconcileObjectFieldIdsWithFilteredFieldMaps(
          flatObjectMetadataMaps,
          flatFieldMetadataMaps,
        );

      if (isDefined(allFlatIndexMaps)) {
        flatIndexMaps = getSubFlatEntityByIdsMapsOrThrow({
          flatEntityIds: flatIndexMetadataIds,
          flatEntityMaps: allFlatIndexMaps,
        });
      }
    }

    const metadataCacheHash = combineCacheHashes(
      hashes,
      SCHEMA_SDL_CACHE_DEPENDENCIES,
    );

    const cachedSdl =
      await this.workspaceCacheStorageService.getGraphQLTypeDefs(
        workspace.id,
        metadataCacheHash,
        scopeApplicationId,
      );

    const sdl = isNonEmptyString(cachedSdl)
      ? cachedSdl
      : await this.computeAndCacheSchemaSDL({
          workspaceId: workspace.id,
          metadataCacheHash,
          applicationId: scopeApplicationId,
          schemaGenerationContext: {
            flatObjectMetadataMaps,
            flatFieldMetadataMaps,
            flatFieldMetadataOptionMaps,
            flatIndexMaps,
          },
        });

    return {
      sdl: isDefined(applicationId)
        ? await this.appendCoreWorkflowAppOperationsToSdl(sdl)
        : sdl,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatIndexMaps,
    };
  }

  private async computeAndCacheSchemaSDL({
    workspaceId,
    metadataCacheHash,
    applicationId,
    schemaGenerationContext,
  }: {
    workspaceId: string;
    metadataCacheHash: string;
    applicationId?: string;
    schemaGenerationContext: SchemaGenerationContext;
  }): Promise<string> {
    const autoGeneratedSchema =
      await this.workspaceGraphQLSchemaGenerator.generateSchema(
        schemaGenerationContext,
      );

    const sdl = printSchema(autoGeneratedSchema);

    await this.workspaceCacheStorageService.setGraphQLTypeDefs(
      workspaceId,
      metadataCacheHash,
      sdl,
      applicationId,
    );

    return sdl;
  }

  private reconcileObjectFieldIdsWithFilteredFieldMaps(
    flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>,
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>,
  ): FlatEntityMaps<FlatObjectMetadata> {
    const filteredFieldIds = new Set(
      Object.keys(flatFieldMetadataMaps.universalIdentifierById),
    );

    const reconciledByUniversalIdentifier: Partial<
      Record<string, FlatObjectMetadata>
    > = {};

    for (const [universalId, object] of Object.entries(
      flatObjectMetadataMaps.byUniversalIdentifier,
    )) {
      if (!isDefined(object)) {
        continue;
      }

      reconciledByUniversalIdentifier[universalId] = {
        ...object,
        fieldIds: object.fieldIds.filter((id) => filteredFieldIds.has(id)),
      };
    }

    return {
      ...flatObjectMetadataMaps,
      byUniversalIdentifier: reconciledByUniversalIdentifier,
    };
  }
}
