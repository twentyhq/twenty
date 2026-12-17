import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { TokenModule } from 'src/engine/core-modules/auth/token/token.module';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { FileTextExtractionModule } from 'src/engine/core-modules/file-text-extraction/file-text-extraction.module';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FileModule } from 'src/engine/core-modules/file/file.module';
import { LogicFunctionExecutionThrottleModule } from 'src/engine/core-modules/logic-function/logic-function-execution-throttle/logic-function-execution-throttle.module';
import { RecordCrudModule } from 'src/engine/core-modules/record-crud/record-crud.module';
import { SecureHttpClientModule } from 'src/engine/core-modules/secure-http-client/secure-http-client.module';
import { CreateCalendarEventTool } from 'src/engine/core-modules/tool/tools/calendar-tool/create-calendar-event-tool';
import { CodeInterpreterTool } from 'src/engine/core-modules/tool/tools/code-interpreter-tool/code-interpreter-tool';
import { DraftEmailTool } from 'src/engine/core-modules/tool/tools/email-tool/draft-email-tool';
import { EmailComposerService } from 'src/engine/core-modules/tool/tools/email-tool/email-composer.service';
import { ListConnectedAccountsTool } from 'src/engine/core-modules/tool/tools/email-tool/list-connected-accounts-tool';
import { SendEmailTool } from 'src/engine/core-modules/tool/tools/email-tool/send-email-tool';
import { CompleteFileUploadTool } from 'src/engine/core-modules/tool/tools/file-upload-tool/complete-file-upload-tool';
import { CreateFileUploadTool } from 'src/engine/core-modules/tool/tools/file-upload-tool/create-file-upload-tool';
import { HttpTool } from 'src/engine/core-modules/tool/tools/http-tool/http-tool';
import { ReadFileTool } from 'src/engine/core-modules/tool/tools/read-file-tool/read-file-tool';
import { ExtractJsonPathsTool } from 'src/engine/core-modules/tool/tools/output-navigation-tool/extract-json-paths-tool';
import { SearchOutputTool } from 'src/engine/core-modules/tool/tools/output-navigation-tool/search-output-tool';
import { SearchHelpCenterTool } from 'src/engine/core-modules/tool/tools/search-help-center-tool/search-help-center-tool';
import { ToolOutputSpillService } from 'src/engine/core-modules/tool/services/tool-output-spill.service';
import { ConnectedAccountMetadataModule } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.module';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { CalendarEventCreationManagerModule } from 'src/modules/calendar/calendar-event-creation-manager/calendar-event-creation-manager.module';
import { MessagingSendManagerModule } from 'src/modules/messaging/message-outbound-manager/messaging-send-manager.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
@Module({
  imports: [
    MessagingSendManagerModule,
    CalendarEventCreationManagerModule,
    TypeOrmModule.forFeature([FileEntity, ConnectedAccountEntity]),
    ConnectedAccountMetadataModule,
    ApplicationModule,
    FeatureFlagModule,
    FileModule,
    FileTextExtractionModule,
    TokenModule,
    RecordCrudModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    SecureHttpClientModule,
    LogicFunctionExecutionThrottleModule,
    WorkspaceCacheModule,
  ],
  providers: [
    HttpTool,
    SendEmailTool,
    DraftEmailTool,
    ListConnectedAccountsTool,
    CreateCalendarEventTool,
    EmailComposerService,
    SearchHelpCenterTool,
    CreateFileUploadTool,
    CompleteFileUploadTool,
    CodeInterpreterTool,
    ExtractJsonPathsTool,
    SearchOutputTool,
    ReadFileTool,
    ToolOutputSpillService,
    provideWorkspaceScopedRepository(FileEntity),
  ],
  exports: [
    HttpTool,
    SendEmailTool,
    DraftEmailTool,
    ListConnectedAccountsTool,
    CreateCalendarEventTool,
    EmailComposerService,
    SearchHelpCenterTool,
    CreateFileUploadTool,
    CompleteFileUploadTool,
    CodeInterpreterTool,
    ExtractJsonPathsTool,
    SearchOutputTool,
    ReadFileTool,
    ToolOutputSpillService,
  ],
})
export class ToolModule {}
