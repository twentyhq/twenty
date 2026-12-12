import { Module } from '@nestjs/common';

import { EgressProxyFeatureFlagListener } from 'src/engine/core-modules/logic-function/logic-function-egress-proxy-vpc/listeners/egress-proxy-feature-flag.listener';
import { TwentyConfigModule } from 'src/engine/core-modules/twenty-config/twenty-config.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [TwentyConfigModule, WorkspaceCacheModule],
  providers: [EgressProxyFeatureFlagListener],
})
export class LogicFunctionEgressProxyVpcModule {}
