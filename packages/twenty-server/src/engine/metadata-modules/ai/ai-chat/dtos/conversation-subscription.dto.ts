import { Field, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@ObjectType('ChatSubscription')
export class ConversationSubscriptionDTO {
  @Field(() => UUIDScalarType)
  id: string;

  @Field(() => String)
  instructions: string;

  @Field(() => Date, { nullable: true })
  runsOnceAt: Date | null;

  @Field(() => String, { nullable: true })
  cronPattern: string | null;

  // Such as opportunity.updated
  @Field(() => String, { nullable: true })
  recordEventName: string | null;

  @Field(() => Date, { nullable: true })
  expiresAt: Date | null;
}
