import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { RecordShareModule } from 'src/engine/permissions/record-share/record-share.module';
import { Module } from '@nestjs/common';

import { CoreCommonApiModule } from 'src/engine/api/common/core-common-api.module';
import { ApiKeyModule } from 'src/engine/core-modules/api-key/api-key.module';
import { CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { CreateManyRecordsService } from 'src/engine/core-modules/record-crud/services/create-many-records.service';
import { CreateRecordService } from 'src/engine/core-modules/record-crud/services/create-record.service';
import { DeleteManyRecordsService } from 'src/engine/core-modules/record-crud/services/delete-many-records.service';
import { DeleteRecordService } from 'src/engine/core-modules/record-crud/services/delete-record.service';
import { FindRecordsService } from 'src/engine/core-modules/record-crud/services/find-records.service';
import { GroupByRecordsService } from 'src/engine/core-modules/record-crud/services/group-by-records.service';
import { MergeManyRecordsService } from 'src/engine/core-modules/record-crud/services/merge-many-records.service';
import { DestroyManyRecordsService } from 'src/engine/core-modules/record-crud/services/destroy-many-records.service';
import { RestoreManyRecordsService } from 'src/engine/core-modules/record-crud/services/restore-many-records.service';
import { UpdateManyRecordsService } from 'src/engine/core-modules/record-crud/services/update-many-records.service';
import { UpdateRecordService } from 'src/engine/core-modules/record-crud/services/update-record.service';
import { UpsertManyRecordsSplitService } from 'src/engine/core-modules/record-crud/services/upsert-many-records-split.service';
import { UpsertManyRecordsService } from 'src/engine/core-modules/record-crud/services/upsert-many-records.service';
import { UpsertRecordService } from 'src/engine/core-modules/record-crud/services/upsert-record.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    CoreCommonApiModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    WorkspaceCacheModule,
    ApiKeyModule,
    PermissionsModule,
    RecordShareModule,
  ],
  providers: [
    CommonApiContextBuilderService,
    CreateRecordService,
    CreateManyRecordsService,
    UpdateRecordService,
    UpdateManyRecordsService,
    DeleteRecordService,
    DeleteManyRecordsService,
    RestoreManyRecordsService,
    DestroyManyRecordsService,
    MergeManyRecordsService,
    FindRecordsService,
    GroupByRecordsService,
    UpsertRecordService,
    UpsertManyRecordsService,
    UpsertManyRecordsSplitService,
  ],
  exports: [
    CommonApiContextBuilderService,
    CreateRecordService,
    CreateManyRecordsService,
    UpdateRecordService,
    UpdateManyRecordsService,
    DeleteRecordService,
    DeleteManyRecordsService,
    RestoreManyRecordsService,
    DestroyManyRecordsService,
    MergeManyRecordsService,
    FindRecordsService,
    GroupByRecordsService,
    UpsertRecordService,
    UpsertManyRecordsService,
  ],
})
export class RecordCrudModule {}
