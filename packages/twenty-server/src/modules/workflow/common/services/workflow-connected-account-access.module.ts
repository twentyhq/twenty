import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkflowConnectedAccountAccessService } from 'src/modules/workflow/common/services/workflow-connected-account-access.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ConnectedAccountEntity]),
    PermissionsModule,
  ],
  providers: [WorkflowConnectedAccountAccessService],
  exports: [WorkflowConnectedAccountAccessService],
})
export class WorkflowConnectedAccountAccessModule {}
