import { Module } from '@nestjs/common';

import { OAuthClientAccessService } from 'src/engine/permissions/application-access/oauth-client-access.service';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [WorkspaceCacheModule],
  providers: [OAuthClientAccessService],
  exports: [OAuthClientAccessService],
})
export class OAuthClientAccessModule {}
