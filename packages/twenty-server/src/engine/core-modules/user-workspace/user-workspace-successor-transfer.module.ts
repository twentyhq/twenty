import { Module } from '@nestjs/common';

import { UserWorkspaceSuccessorTransferService } from 'src/engine/core-modules/user-workspace/services/user-workspace-successor-transfer.service';
import { UserWorkspaceSuccessorModule } from 'src/engine/core-modules/user-workspace/user-workspace-successor.module';
import { ConnectedAccountMetadataModule } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.module';
import { PrivateMetadataSuccessorTransferModule } from 'src/engine/permissions/metadata-permissions/private-metadata-successor-transfer.module';
import { PrivateRecordModule } from 'src/engine/permissions/private-record/private-record.module';
import { RecordShareModule } from 'src/engine/permissions/record-share/record-share.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    ConnectedAccountMetadataModule,
    PrivateRecordModule,
    RecordShareModule,
    UserWorkspaceSuccessorModule,
    WorkspaceCacheModule,
    PrivateMetadataSuccessorTransferModule,
  ],
  providers: [UserWorkspaceSuccessorTransferService],
  exports: [UserWorkspaceSuccessorTransferService],
})
export class UserWorkspaceSuccessorTransferModule {}
