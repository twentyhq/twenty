import { Module } from '@nestjs/common';

import { CallCreateManyPreQueryHook } from 'src/modules/call/query-hooks/call-create-many.pre-query-hook';
import { CallCreateOnePreQueryHook } from 'src/modules/call/query-hooks/call-create-one.pre-query-hook';
import { CallParticipantCreateManyPreQueryHook } from 'src/modules/call/query-hooks/call-participant-create-many.pre-query-hook';
import { CallParticipantCreateOnePreQueryHook } from 'src/modules/call/query-hooks/call-participant-create-one.pre-query-hook';

@Module({
  providers: [
    CallCreateOnePreQueryHook,
    CallCreateManyPreQueryHook,
    CallParticipantCreateOnePreQueryHook,
    CallParticipantCreateManyPreQueryHook,
  ],
})
export class CallQueryHookModule {}
