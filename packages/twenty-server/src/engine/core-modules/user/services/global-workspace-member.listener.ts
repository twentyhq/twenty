import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { randomUUID } from 'crypto';
import { isDefined } from 'twenty-shared/utils';
import type {
  ObjectRecordEvent,
  ObjectRecordUpdateEvent,
  ObjectRecordUpsertEvent,
} from 'twenty-shared/database-events';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { WORKSPACE_CACHE_TTL_MS } from 'src/engine/workspace-cache/constants/workspace-cache-ttl-ms.constant';
import { INVALIDATE_WORKSPACE_MEMBER_RECORDS_SCRIPT } from 'src/engine/core-modules/user/constants/invalidate-workspace-member-records-script.constant';
import { workspaceMemberVersionKey } from 'src/engine/core-modules/user/services/workspace-member-record-cache';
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
    @InjectCacheStorage(CacheStorageNamespace.EngineWorkspace)
    private readonly storage: CacheStorageService,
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
    const updatedFields = events.flatMap(
      ({ properties }) => properties.updatedFields ?? [],
    );
    const isProfileUpdate =
      events.every(
        ({ properties }) =>
          isDefined(properties.before) && isDefined(properties.updatedFields),
      ) &&
      !updatedFields.some((field) =>
        ['id', 'userId', 'deletedAt'].includes(field),
      );

    await this.invalidateMembers(
      workspaceId,
      events,
      isProfileUpdate ? updatedFields : undefined,
    );
  }

  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.DELETED)
  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.DESTROYED)
  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.RESTORED)
  async handleWorkspaceMemberEvent({
    workspaceId,
    events,
  }: Pick<WorkspaceEventBatch<ObjectRecordEvent>, 'workspaceId' | 'events'>) {
    await this.invalidateMembers(workspaceId, events);
  }

  private async invalidateMembers(
    workspaceId: string,
    events: ObjectRecordEvent[],
    updatedFields?: string[],
  ) {
    const keys = events.map(({ recordId }) =>
      workspaceMemberVersionKey(workspaceId, recordId),
    );

    if (isDefined(updatedFields)) {
      await this.storage.runScript({
        script: INVALIDATE_WORKSPACE_MEMBER_RECORDS_SCRIPT,
        keys: [`flatWorkspaceMemberMaps:${workspaceId}:hash`, ...keys],
        args: [randomUUID(), String(WORKSPACE_CACHE_TTL_MS)],
      });
    } else {
      await Promise.all([
        this.storage.mdel(keys),
        this.workspaceCacheService.flush(workspaceId, [
          'flatWorkspaceMemberMaps',
        ]),
      ]);
    }

    await this.eventEmitter.emitAsync(
      WORKSPACE_MEMBER_CACHE_INVALIDATED_EVENT,
      {
        workspaceId,
        updatedFields,
      } satisfies WorkspaceMemberCacheInvalidatedEvent,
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
