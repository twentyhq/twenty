/* @license Enterprise */

import { Module } from '@nestjs/common';

import { RelatedRecordPathModule } from 'src/engine/metadata-modules/related-record-path/related-record-path.module';
import { ListRelatedRecordPathsTool } from 'src/engine/metadata-modules/related-record-path/tools/list-related-record-paths.tool';
import { UpsertRelatedRecordPathTool } from 'src/engine/metadata-modules/related-record-path/tools/upsert-related-record-path.tool';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [RelatedRecordPathModule, WorkspaceCacheModule],
  providers: [
    ListRelatedRecordPathsTool,
    UpsertRelatedRecordPathTool,
  ],
})
export class RelatedRecordPathToolsModule {}
