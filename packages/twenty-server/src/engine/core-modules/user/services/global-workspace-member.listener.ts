import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { isDefined } from 'twenty-shared/utils';
import type {
  ObjectRecordUpdateEvent,
  ObjectRecordUpsertEvent,
} from 'twenty-shared/database-events';

import { WORKSPACE_MEMBER_CACHE_INVALIDATED_EVENT } from 'src/engine/core-modules/user/constants/workspace-member-cache-invalidated-event.constant';
import { type WorkspaceMemberCacheInvalidatedEvent } from 'src/engine/core-modules/user/types/workspace-member-cache-invalidated-event.type';
import { OnDatabaseBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-database-batch-event.decorator';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

@Injectable()
export class GlobalWorkspaceMemberListener {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly userWorkspaceService: UserWorkspaceService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  // The ORM emits UPSERTED alongside both CREATED and UPDATED.
  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.UPSERTED)
  async handleWorkspaceMemberUpserted({
    workspaceId,
    events,
  }: Pick<
    WorkspaceEventBatch<ObjectRecordUpsertEvent>,
    'workspaceId' | 'events'
  >) {
    const isUpdate = events.every(
      ({ properties }) =>
        isDefined(properties.before) && isDefined(properties.updatedFields),
    );

    await this.invalidateWorkspaceMembers({
      workspaceId,
      updatedFields: isUpdate
        ? events.flatMap(({ properties }) => properties.updatedFields ?? [])
        : undefined,
    });
  }

  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.DELETED)
  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.DESTROYED)
  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.RESTORED)
  async handleWorkspaceMemberEvent({
    workspaceId,
  }: Pick<WorkspaceEventBatch<never>, 'workspaceId'>) {
    await this.invalidateWorkspaceMembers({ workspaceId });
  }

  private async invalidateWorkspaceMembers(
    event: WorkspaceMemberCacheInvalidatedEvent,
  ) {
    await this.workspaceCacheService.flush(event.workspaceId, [
      'flatWorkspaceMemberMaps',
    ]);

    await this.eventEmitter.emitAsync(
      WORKSPACE_MEMBER_CACHE_INVALIDATED_EVENT,
      event,
    );
  }

  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.UPDATED)
  async syncUserWorkspaceLocale(
    payload: WorkspaceEventBatch<
      ObjectRecordUpdateEvent<WorkspaceMemberWorkspaceEntity>
    >,
  ) {
    for (const event of payload.events) {
      const { after } = event.properties;

      if (!isDefined(event.properties.diff?.locale) || !isDefined(after)) {
        continue;
      }

      const userWorkspace =
        await this.userWorkspaceService.getUserWorkspaceForUser({
          userId: after.userId,
          workspaceId: payload.workspaceId,
          relations: [],
        });

      if (!isDefined(userWorkspace) || userWorkspace.locale === after.locale) {
        continue;
      }

      await this.userWorkspaceService.updateUserWorkspaceLocaleForUserWorkspace(
        {
          locale: after.locale,
          userWorkspaceId: userWorkspace.id,
        },
      );
    }
  }
}
