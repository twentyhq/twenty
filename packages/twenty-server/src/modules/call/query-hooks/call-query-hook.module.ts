import { Module } from '@nestjs/common';

import { CallTargetCreateManyPreQueryHook } from 'src/modules/call/query-hooks/call-target/call-target-create-many.pre-query-hook';
import { CallTargetCreateOnePreQueryHook } from 'src/modules/call/query-hooks/call-target/call-target-create-one.pre-query-hook';

@Module({
  providers: [
    CallTargetCreateOnePreQueryHook,
    CallTargetCreateManyPreQueryHook,
  ],
})
export class CallQueryHookModule {}
