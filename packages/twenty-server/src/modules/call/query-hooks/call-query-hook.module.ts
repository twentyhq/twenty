import { Module } from '@nestjs/common';

import { CallParticipantCreateManyPreQueryHook } from 'src/modules/call/query-hooks/call-participant/call-participant-create-many.pre-query-hook';
import { CallParticipantCreateOnePreQueryHook } from 'src/modules/call/query-hooks/call-participant/call-participant-create-one.pre-query-hook';
import { CallTargetCreateManyPreQueryHook } from 'src/modules/call/query-hooks/call-target/call-target-create-many.pre-query-hook';
import { CallTargetCreateOnePreQueryHook } from 'src/modules/call/query-hooks/call-target/call-target-create-one.pre-query-hook';

@Module({
  providers: [
    CallParticipantCreateOnePreQueryHook,
    CallParticipantCreateManyPreQueryHook,
    CallTargetCreateOnePreQueryHook,
    CallTargetCreateManyPreQueryHook,
  ],
})
export class CallQueryHookModule {}
