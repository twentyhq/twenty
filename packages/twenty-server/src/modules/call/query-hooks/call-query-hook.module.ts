import { Module } from '@nestjs/common';

import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { CallParticipantCreateManyPreQueryHook } from 'src/modules/call/query-hooks/call-participant/call-participant-create-many.pre-query-hook';
import { CallParticipantCreateOnePreQueryHook } from 'src/modules/call/query-hooks/call-participant/call-participant-create-one.pre-query-hook';
import { CallParticipantUpdateManyPreQueryHook } from 'src/modules/call/query-hooks/call-participant/call-participant-update-many.pre-query-hook';
import { CallParticipantUpdateOnePreQueryHook } from 'src/modules/call/query-hooks/call-participant/call-participant-update-one.pre-query-hook';
import { CallTargetCreateManyPreQueryHook } from 'src/modules/call/query-hooks/call-target/call-target-create-many.pre-query-hook';
import { CallTargetCreateOnePreQueryHook } from 'src/modules/call/query-hooks/call-target/call-target-create-one.pre-query-hook';
import { CallObjectIdentityService } from 'src/modules/call/query-hooks/services/call-object-identity.service';

@Module({
  imports: [WorkspaceCacheModule],
  providers: [
    CallObjectIdentityService,
    CallParticipantCreateOnePreQueryHook,
    CallParticipantCreateManyPreQueryHook,
    CallParticipantUpdateOnePreQueryHook,
    CallParticipantUpdateManyPreQueryHook,
    CallTargetCreateOnePreQueryHook,
    CallTargetCreateManyPreQueryHook,
  ],
})
export class CallQueryHookModule {}
