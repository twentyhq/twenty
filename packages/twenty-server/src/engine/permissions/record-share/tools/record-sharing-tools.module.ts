/* @license Enterprise */

import { Module } from '@nestjs/common';

import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { RecordShareModule } from 'src/engine/permissions/record-share/record-share.module';
import { GetRecordSharingTool } from 'src/engine/permissions/internal/record-share/tools/get-record-sharing.tool';
import { SetRecordPrivateTool } from 'src/engine/permissions/internal/record-share/tools/set-record-private.tool';
import { ShareRecordTool } from 'src/engine/permissions/internal/record-share/tools/share-record.tool';
import { UnshareRecordTool } from 'src/engine/permissions/internal/record-share/tools/unshare-record.tool';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [RecordShareModule, PermissionsModule, WorkspaceCacheModule],
  providers: [
    GetRecordSharingTool,
    ShareRecordTool,
    UnshareRecordTool,
    SetRecordPrivateTool,
  ],
})
export class RecordSharingToolsModule {}
