import { type Request } from 'express';
import { parse } from 'graphql';

import { DirectExecutionService } from 'src/engine/api/graphql/direct-execution/direct-execution.service';
import { type WorkspaceResolverRunnerService } from 'src/engine/api/graphql/direct-execution/services/workspace-resolver-runner.service';
import { type WorkspaceGraphqlSchemaSDLService } from 'src/engine/api/graphql/workspace-graphql-schema-sdl/workspace-graphql-schema-sdl.service';
import { type ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { type I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { type MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

jest.mock(
  'src/engine/api/graphql/direct-execution/services/workspace-resolver-runner.service',
  () => ({ WorkspaceResolverRunnerService: class {} }),
);

const EMPTY_FLAT_ENTITY_MAPS = {
  byUniversalIdentifier: {},
  universalIdentifierById: {},
  universalIdentifiersByApplicationId: {},
};

describe('DirectExecutionService', () => {
  const buildService = () => {
    const workspaceCacheService = {
      getOrRecompute: jest.fn().mockResolvedValue({
        graphQLResolverNameMap: {
          companies: {
            method: 'findMany',
            objectMetadataUniversalIdentifier: 'missing-object',
          },
        },
        flatObjectMetadataMaps: EMPTY_FLAT_ENTITY_MAPS,
        flatFieldMetadataMapsOrm: EMPTY_FLAT_ENTITY_MAPS,
        flatIndexMaps: EMPTY_FLAT_ENTITY_MAPS,
      }),
    };
    const workspaceGraphqlSchemaSDLService = {
      getOrComputeSchemaSDL: jest.fn().mockResolvedValue({
        sdl: 'type Query { companies: String }',
      }),
    };

    const service = new DirectExecutionService(
      {} as WorkspaceManyOrAllFlatEntityMapsCacheService,
      workspaceCacheService as unknown as WorkspaceCacheService,
      workspaceGraphqlSchemaSDLService as unknown as WorkspaceGraphqlSchemaSDLService,
      { get: jest.fn() } as unknown as TwentyConfigService,
      {} as I18nService,
      {
        getMeter: () => ({ createHistogram: () => ({ record: jest.fn() }) }),
      } as unknown as MetricsService,
      {} as WorkspaceResolverRunnerService,
      { captureExceptions: jest.fn() } as unknown as ExceptionHandlerService,
    );

    return { service, workspaceCacheService, workspaceGraphqlSchemaSDLService };
  };

  it('keeps the introspection result when a query mixes __schema with workspace fields', async () => {
    const query = '{ __schema { queryType { name } } companies }';
    const request = {
      workspace: { id: 'workspace-id' },
      body: { query },
    } as unknown as Request;

    const { service, workspaceCacheService, workspaceGraphqlSchemaSDLService } =
      buildService();

    const result = await service.execute(request, parse(query), true, true);

    expect(result?.data?.__schema).toEqual({ queryType: { name: 'Query' } });
    expect(result?.errors).toHaveLength(1);
    expect(result?.errors?.[0].message).toContain('missing-object');
    expect(
      workspaceGraphqlSchemaSDLService.getOrComputeSchemaSDL,
    ).toHaveBeenCalledTimes(1);
    expect(
      workspaceGraphqlSchemaSDLService.getOrComputeSchemaSDL,
    ).toHaveBeenCalledWith(request.workspace, undefined);
    expect(workspaceCacheService.getOrRecompute).toHaveBeenCalledTimes(1);
    expect(workspaceCacheService.getOrRecompute).toHaveBeenCalledWith(
      'workspace-id',
      expect.arrayContaining(['graphQLResolverNameMap']),
    );
  });
});
