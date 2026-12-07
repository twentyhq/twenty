/* @license Enterprise */

import { Module } from '@nestjs/common';

import { RelatedRecordPathModule } from 'src/engine/metadata-modules/related-record-path/related-record-path.module';
import { CreateRelatedRecordPathTool } from 'src/engine/metadata-modules/related-record-path/tools/create-related-record-path.tool';
import { DeleteRelatedRecordPathTool } from 'src/engine/metadata-modules/related-record-path/tools/delete-related-record-path.tool';
import { ListRelatedRecordPathsTool } from 'src/engine/metadata-modules/related-record-path/tools/list-related-record-paths.tool';
import { UpdateRelatedRecordPathTool } from 'src/engine/metadata-modules/related-record-path/tools/update-related-record-path.tool';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [RelatedRecordPathModule, WorkspaceCacheModule],
  providers: [
    ListRelatedRecordPathsTool,
    CreateRelatedRecordPathTool,
    UpdateRelatedRecordPathTool,
    DeleteRelatedRecordPathTool,
  ],
})
export class RelatedRecordPathToolsModule {}
