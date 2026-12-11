import { Module } from '@nestjs/common';

import { CallParticipantMatchParticipantJob } from 'src/modules/call/call-participant-manager/jobs/call-participant-match-participant.job';
import { CallParticipantPersonMatchParticipantJob } from 'src/modules/call/call-participant-manager/jobs/call-participant-person-match-participant.job';
import { CallParticipantPersonListener } from 'src/modules/call/call-participant-manager/listeners/call-participant-person.listener';
import { CallParticipantListener } from 'src/modules/call/call-participant-manager/listeners/call-participant.listener';
import { CallParticipantMatchingService } from 'src/modules/call/call-participant-manager/services/call-participant-matching.service';
import { MatchParticipantModule } from 'src/modules/match-participant/match-participant.module';

@Module({
  imports: [MatchParticipantModule],
  providers: [
    CallParticipantMatchingService,
    CallParticipantMatchParticipantJob,
    CallParticipantPersonMatchParticipantJob,
    CallParticipantListener,
    CallParticipantPersonListener,
  ],
})
export class CallParticipantManagerModule {}
