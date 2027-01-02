import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { type FlatMcpServerMaps } from 'src/engine/metadata-modules/flat-mcp-server/types/flat-mcp-server-maps.type';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_MCP_SERVER_ROWS_REQUIREMENT = {
  mcpServer: true,
  application: ['id', 'universalIdentifier'],
  connectionProvider: ['id', 'universalIdentifier'],
} as const;

@Injectable()
@WorkspaceCache('flatMcpServerMaps', { packingPonderation: 1 })
export class WorkspaceFlatMcpServerMapCacheService extends MetadataFlatEntityMapsCacheProvider<'mcpServer'> {
  override readonly rowsRequirement = FLAT_MCP_SERVER_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_MCP_SERVER_ROWS_REQUIREMENT
  >): FlatMcpServerMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'mcpServer',
      rows,
    });
  }
}
