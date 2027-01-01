import { Module } from '@nestjs/common';

import { CommonSelectFieldsBuilder } from 'src/engine/api/common/common-select-fields/common-select-fields-builder';

import { CommonArgsProcessors } from 'src/engine/api/common/common-args-processors/common-args-processors';
import { FilterArgProcessorService } from 'src/engine/api/common/common-args-processors/filter-arg-processor/filter-arg-processor.service';
import { GroupByArgProcessorService } from 'src/engine/api/common/common-args-processors/group-by-arg-processor/group-by-arg-processor.service';
import { ProcessNestedRelationsHelper } from 'src/engine/api/common/common-nested-relations-processor/process-nested-relations.helper';
import { CommonQueryRunners } from 'src/engine/api/common/common-query-runners/common-query-runners';
import { CommonResultGettersService } from 'src/engine/api/common/common-result-getters/common-result-getters.service';
import { GroupByWithRecordsService } from 'src/engine/api/common/common-query-runners/group-by/services/group-by-with-records.service';
import { ViewRecordQueryService } from 'src/engine/api/common/common-query-runners/view/services/view-record-query.service';
import { WorkspaceQueryHookModule } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/workspace-query-hook.module';
import { EventLogEmitterModule } from 'src/engine/core-modules/event-logs/emit/event-log-emitter.module';
import { FileModule } from 'src/engine/core-modules/file/file.module';
import { MetricsModule } from 'src/engine/core-modules/metrics/metrics.module';
import { RecordPositionModule } from 'src/engine/core-modules/record-position/record-position.module';
import { RecordTransformerModule } from 'src/engine/core-modules/record-transformer/record-transformer.module';
import { UsageLimitModule } from 'src/engine/core-modules/usage-limit/usage-limit.module';
import { UsageModule } from 'src/engine/core-modules/usage/usage.module';
import { ViewFilterGroupModule } from 'src/engine/metadata-modules/view-filter-group/view-filter-group.module';
import { ViewSortModule } from 'src/engine/metadata-modules/view-sort/view-sort.module';
import { ViewFilterModule } from 'src/engine/metadata-modules/view-filter/view-filter.module';
import { ViewModule } from 'src/engine/metadata-modules/view/view.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { PrivateRecordModule } from 'src/engine/permissions/private-record/private-record.module';
import { RecordShareModule } from 'src/engine/permissions/record-share/record-share.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { MetadataVisibilityModule } from 'src/engine/permissions/metadata-permissions/metadata-visibility.module';

@Module({
  imports: [
    MetadataVisibilityModule,
    WorkspaceQueryHookModule,
    EventLogEmitterModule,
    FileModule,
    ViewModule,
    ViewFilterModule,
    ViewFilterGroupModule,
    ViewSortModule,
    UsageLimitModule,
    UsageModule,
    MetricsModule,
    RecordPositionModule,
    PermissionsModule,
    PrivateRecordModule,
    RecordShareModule,
    RecordTransformerModule,
    WorkspaceCacheModule,
  ],
  providers: [
    CommonSelectFieldsBuilder,
    ProcessNestedRelationsHelper,
    ...CommonArgsProcessors,
    ...CommonQueryRunners,
    CommonResultGettersService,
    GroupByWithRecordsService,
    ViewRecordQueryService,
  ],
  exports: [
    ...CommonQueryRunners,
    CommonSelectFieldsBuilder,
    FilterArgProcessorService,
    GroupByArgProcessorService,
  ],
})
export class CoreCommonApiModule {}
