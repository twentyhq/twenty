import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { type ObjectRecordDestroyEvent } from 'twenty-shared/database-events';

import { OnDatabaseBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-database-batch-event.decorator';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { InboxThreadLifecycleService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-lifecycle.service';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';

// a listener rather than a destroy hook: destroys come from both the record API and chat mutations,
// and a destroy hook only sees the selected columns of a row that is already gone
@Injectable()
export class InboxThreadLifecycleListener {
  constructor(
    private readonly threadLifecycleService: InboxThreadLifecycleService,
  ) {}

  @OnDatabaseBatchEvent('inboxThread', DatabaseEventAction.DESTROYED)
  async handleDestroyedThreads(
    payload: WorkspaceEventBatch<
      ObjectRecordDestroyEvent<InboxThreadWorkspaceEntity>
    >,
  ): Promise<void> {
    for (const event of payload.events) {
      const { id, activeStreamId } = event.properties.before;

      if (isNonEmptyString(activeStreamId)) {
        await this.threadLifecycleService.cancelStream({
          threadId: id,
          streamId: activeStreamId,
        });
      }
      this.threadLifecycleService.releaseThreadSandboxBestEffort({
        workspaceId: payload.workspaceId,
        threadId: id,
      });
    }
  }
}
