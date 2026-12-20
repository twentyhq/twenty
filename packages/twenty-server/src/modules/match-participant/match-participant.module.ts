import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { ReconcilePersonCompanyTargetsJob } from 'src/modules/match-participant/jobs/reconcile-person-company-targets.job';
import { ParticipantConnectedAccountListener } from 'src/modules/match-participant/listeners/participant-connected-account.listener';
import { ParticipantTargetPersonListener } from 'src/modules/match-participant/listeners/participant-target-person.listener';
import { MatchParticipantService } from 'src/modules/match-participant/match-participant.service';
import { PersonHandleFieldService } from 'src/modules/match-participant/person-handle-field/person-handle-field.service';
import { ParticipantTargetReconciliationService } from 'src/modules/match-participant/participant-target-reconciliation.service';
import { WorkspaceMemberHandleService } from 'src/modules/match-participant/workspace-member-handle.service';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ConnectedAccountEntity,
      MessageChannelEntity,
      UserWorkspaceEntity,
    ]),
    WorkspaceCacheModule,
  ],
  providers: [
    MatchParticipantService,
    ParticipantTargetReconciliationService,
    PersonHandleFieldService,
    ReconcilePersonCompanyTargetsJob,
    ParticipantConnectedAccountListener,
    ParticipantTargetPersonListener,
    WorkspaceMemberHandleService,
  ],
  exports: [
    MatchParticipantService,
    ParticipantTargetReconciliationService,
    PersonHandleFieldService,
  ],
})
export class MatchParticipantModule {}
