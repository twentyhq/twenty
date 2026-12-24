import { Module } from '@nestjs/common';

import { WorkspaceFlatAgentMapCacheService } from 'src/engine/metadata-modules/flat-agent/services/workspace-flat-agent-map-cache.service';
@Module({
  providers: [WorkspaceFlatAgentMapCacheService],
})
export class FlatAgentModule {}
