/* @license Enterprise */

import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { type ObjectRecordUpdateEvent } from 'twenty-shared/database-events';
import { isDefined } from 'twenty-shared/utils';

import { WORKSPACE_MEMBER_CACHE_INVALIDATED_EVENT } from 'src/engine/core-modules/user/constants/workspace-member-cache-invalidated-event.constant';
import { type WorkspaceMemberCacheInvalidatedEvent } from 'src/engine/core-modules/user/types/workspace-member-cache-invalidated-event.type';
import { OnDatabaseBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-database-batch-event.decorator';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { AccessGroupSyncSchedulerService } from 'src/engine/permissions/internal/access-group/services/access-group-sync-scheduler.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { findWorkspaceMemberRelationFieldNamesOfObject } from 'src/engine/permissions/internal/access-group/utils/find-workspace-member-relation-field-names-of-object.util';
import { isWorkspaceMemberUpdateAffectingAccessGroups } from 'src/engine/permissions/internal/access-group/utils/is-workspace-member-update-affecting-access-groups.util';
import { type MetadataEventBatch } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';
import { buildRlsWorkspaceMemberPredicates } from 'src/engine/permissions/internal/rls/utils/build-rls-workspace-member-predicates.util';

@Injectable()
export class AccessGroupSyncListener {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly accessGroupSyncSchedulerService: AccessGroupSyncSchedulerService,
  ) {}

  @OnEvent('metadata.role.*')
  @OnEvent('metadata.roleTarget.*')
  @OnEvent('metadata.objectPermission.*')
  @OnEvent('metadata.fieldPermission.*')
  @OnEvent('metadata.objectMetadata.*')
  @OnEvent('metadata.rowLevelPermissionPredicate.*')
  @OnEvent('metadata.rowLevelPermissionPredicateGroup.*')
  async handleMetadataEvent({
    workspaceId,
  }: Pick<MetadataEventBatch, 'workspaceId'>): Promise<void> {
    await this.accessGroupSyncSchedulerService.scheduleSync({
      workspaceId,
    });
  }

  @OnEvent('metadata.relatedRecordPath.*')
  async handleRelatedRecordPathEvent({
    workspaceId,
  }: Pick<MetadataEventBatch, 'workspaceId'>): Promise<void> {
    await this.accessGroupSyncSchedulerService.scheduleSync({
      workspaceId,
      isRelatedRecordPathChanged: true,
    });
  }

  @OnEvent(WORKSPACE_MEMBER_CACHE_INVALIDATED_EVENT)
  async handleWorkspaceMemberCacheInvalidated({
    workspaceId,
    updatedFields,
  }: WorkspaceMemberCacheInvalidatedEvent): Promise<void> {
    if (!isDefined(updatedFields)) {
      await this.accessGroupSyncSchedulerService.scheduleSync({ workspaceId });

      return;
    }

    if (updatedFields.length === 0) {
      return;
    }

    const { rolesPermissions, flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'rolesPermissions',
        'flatFieldMetadataMaps',
      ]);

    if (
      isWorkspaceMemberUpdateAffectingAccessGroups({
        updatedFields,
        rlsWorkspaceMemberPredicates:
          buildRlsWorkspaceMemberPredicates(rolesPermissions),
        flatFieldMetadataMaps,
      })
    ) {
      await this.accessGroupSyncSchedulerService.scheduleSync({ workspaceId });
    }
  }

  @OnDatabaseBatchEvent('*', DatabaseEventAction.UPDATED)
  async handleRecordUpdateReachedByWorkspaceMemberRelation({
    workspaceId,
    objectMetadata,
    events,
  }: Pick<
    WorkspaceEventBatch<ObjectRecordUpdateEvent>,
    'workspaceId' | 'objectMetadata' | 'events'
  >): Promise<void> {
    const fieldNames = await this.findWorkspaceMemberRelationFieldNames({
      workspaceId,
      objectMetadataId: objectMetadata.id,
    });
    const isWorkspaceMemberRelationFieldUpdated = events.some(
      ({ properties }) =>
        properties.updatedFields.some((updatedField) =>
          fieldNames.includes(updatedField),
        ),
    );

    if (!isWorkspaceMemberRelationFieldUpdated) {
      return;
    }

    await this.refreshWorkspaceMemberRelationValuesAndScheduleSync(workspaceId);
  }

  @OnDatabaseBatchEvent('*', DatabaseEventAction.CREATED)
  @OnDatabaseBatchEvent('*', DatabaseEventAction.DELETED)
  @OnDatabaseBatchEvent('*', DatabaseEventAction.DESTROYED)
  @OnDatabaseBatchEvent('*', DatabaseEventAction.RESTORED)
  async handleRecordEventReachedByWorkspaceMemberRelation({
    workspaceId,
    objectMetadata,
  }: Pick<
    WorkspaceEventBatch<never>,
    'workspaceId' | 'objectMetadata'
  >): Promise<void> {
    const fieldNames = await this.findWorkspaceMemberRelationFieldNames({
      workspaceId,
      objectMetadataId: objectMetadata.id,
    });

    if (fieldNames.length === 0) {
      return;
    }

    await this.refreshWorkspaceMemberRelationValuesAndScheduleSync(workspaceId);
  }

  private async findWorkspaceMemberRelationFieldNames({
    workspaceId,
    objectMetadataId,
  }: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<string[]> {
    const { rolesPermissions, flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'rolesPermissions',
        'flatFieldMetadataMaps',
      ]);

    return findWorkspaceMemberRelationFieldNamesOfObject({
      rlsWorkspaceMemberPredicates:
        buildRlsWorkspaceMemberPredicates(rolesPermissions),
      flatFieldMetadataMaps,
      objectMetadataId,
    });
  }

  private async refreshWorkspaceMemberRelationValuesAndScheduleSync(
    workspaceId: string,
  ): Promise<void> {
    await this.workspaceCacheService.flush(workspaceId, [
      'rlsWorkspaceMemberRelationValueMaps',
    ]);
    await this.accessGroupSyncSchedulerService.scheduleSync({
      workspaceId,
    });
  }
}
