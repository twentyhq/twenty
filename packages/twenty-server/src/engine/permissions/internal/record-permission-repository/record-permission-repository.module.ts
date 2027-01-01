/* @license Enterprise */

import { Module } from '@nestjs/common';

import { RecordAccessGroupRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-access-group.repository';
import { AccessGroupRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/access-group.repository';
import { RecordPermissionQueryService } from 'src/engine/permissions/internal/record-permission-repository/services/record-permission-query.service';
import { RecordRuleReadRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-rule-read.repository';
import { PrivateRecordRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/private-record.repository';
import { RecordShareRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-share.repository';
import { WorkspaceQueryExecutorModule } from 'src/engine/workspace-query-executor/workspace-query-executor.module';

@Module({
  imports: [WorkspaceQueryExecutorModule],
  providers: [
    RecordAccessGroupRepository,
    AccessGroupRepository,
    RecordPermissionQueryService,
    RecordRuleReadRepository,
    RecordShareRepository,
    PrivateRecordRepository,
  ],
  exports: [
    RecordAccessGroupRepository,
    AccessGroupRepository,
    RecordPermissionQueryService,
    RecordRuleReadRepository,
    RecordShareRepository,
    PrivateRecordRepository,
  ],
})
export class RecordPermissionRepositoryModule {}
