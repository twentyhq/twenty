import { Module } from '@nestjs/common';

import { CallParticipantCreateManyPreQueryHook } from 'src/modules/call/query-hooks/call-participant-create-many.pre-query-hook';
import { CallParticipantCreateOnePreQueryHook } from 'src/modules/call/query-hooks/call-participant-create-one.pre-query-hook';

@Module({
  providers: [
    CallParticipantCreateOnePreQueryHook,
    CallParticipantCreateManyPreQueryHook,
  ],
})
export class CallParticipantQueryHookModule {}
