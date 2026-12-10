import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('InboxTriageCounts')
export class InboxTriageCountsDTO {
  @Field(() => Int)
  openCount: number;

  @Field(() => Int)
  needsInputCount: number;

  @Field(() => Int)
  mentionedCount: number;

  @Field(() => Int)
  assignedToMeCount: number;

  @Field(() => Int)
  assignedCount: number;

  @Field(() => Int)
  unassignedCount: number;
}
