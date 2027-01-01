import { Module } from '@nestjs/common';

import { CoreCommonApiModule } from 'src/engine/api/common/core-common-api.module';
import { RecordCrudModule } from 'src/engine/core-modules/record-crud/record-crud.module';
import { RecordFilesResolverModule } from 'src/engine/core-modules/tool-provider/record-files-resolver.module';
import { InboxThreadModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-thread.module';
import { AttachConversationToRecordsTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/attach-conversation-to-records.tool';
import { CreateInboxChannelTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/create-inbox-channel.tool';
import { DeleteInboxChannelTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/delete-inbox-channel.tool';
import { ListInboxChannelsTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/list-inbox-channels.tool';
import { UpdateInboxChannelTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/update-inbox-channel.tool';
import { UpdateInboxThreadTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/update-inbox-thread.tool';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

@Module({
  imports: [
    InboxThreadModule,
    PermissionsModule,
    CoreCommonApiModule,
    RecordCrudModule,
    RecordFilesResolverModule,
  ],
  providers: [
    AttachConversationToRecordsTool,
    ListInboxChannelsTool,
    CreateInboxChannelTool,
    UpdateInboxChannelTool,
    DeleteInboxChannelTool,
    UpdateInboxThreadTool,
  ],
})
export class InboxToolsModule {}
