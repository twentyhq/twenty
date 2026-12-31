import { Module } from '@nestjs/common';

import { MetadataReferenceResolverService } from 'src/engine/core-modules/tool-provider/services/metadata-reference-resolver.service';
import { CreateTriggerTool } from 'src/engine/metadata-modules/trigger/tools/create-trigger.tool';
import { DeleteTriggerTool } from 'src/engine/metadata-modules/trigger/tools/delete-trigger.tool';
import { ListTriggersTool } from 'src/engine/metadata-modules/trigger/tools/list-triggers.tool';
import { TriggerToolAccessService } from 'src/engine/metadata-modules/trigger/tools/services/trigger-tool-access.service';
import { TriggerToolDefinitionService } from 'src/engine/metadata-modules/trigger/tools/services/trigger-tool-definition.service';
import { UpdateTriggerTool } from 'src/engine/metadata-modules/trigger/tools/update-trigger.tool';
import { TriggerModule } from 'src/engine/metadata-modules/trigger/trigger.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [TriggerModule, WorkspaceCacheModule],
  providers: [
    MetadataReferenceResolverService,
    TriggerToolAccessService,
    TriggerToolDefinitionService,
    ListTriggersTool,
    CreateTriggerTool,
    UpdateTriggerTool,
    DeleteTriggerTool,
  ],
})
export class TriggerToolsModule {}
