import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType('TriggerApplyApplicationResult')
export class TriggerApplyApplicationResultDTO {
  @Field()
  jobId: string;
}
