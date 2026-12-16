import { Module } from '@nestjs/common';

import { MetricsModule } from 'src/engine/core-modules/metrics/metrics.module';
import { PendingWakeUpModule } from 'src/engine/core-modules/pending-wake-up/pending-wake-up.module';
import { InboxThreadModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-thread.module';
import { InboxCancelSubscriberService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-cancel-subscriber.service';
import { InboxEventPublisherService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-event-publisher.service';
import { InboxStreamHeartbeatService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-heartbeat.service';
import { InboxStreamRecoveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-recovery.service';
import { InboxWaitingRunService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-waiting-run.service';
import { AgentRunStopService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-run-stop.service';
import { AgentTurnStreamService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-turn-stream.service';
import { AgentHistoryModule } from 'src/engine/metadata-modules/ai/ai-history/ai-history.module';

@Module({
  imports: [
    InboxThreadModule,
    AgentHistoryModule,
    MetricsModule,
    PendingWakeUpModule,
  ],
  providers: [
    InboxCancelSubscriberService,
    InboxEventPublisherService,
    InboxStreamHeartbeatService,
    InboxStreamRecoveryService,
    InboxWaitingRunService,
    AgentRunStopService,
    AgentTurnStreamService,
  ],
  exports: [
    InboxEventPublisherService,
    InboxStreamHeartbeatService,
    InboxStreamRecoveryService,
    InboxWaitingRunService,
    AgentRunStopService,
    AgentTurnStreamService,
  ],
})
export class InboxStreamStateModule {}
