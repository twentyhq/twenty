import { Field, ObjectType } from '@nestjs/graphql';

import GraphQLJSON from 'graphql-type-json';

// Typed as JSON because the payload is AgentStreamEvent
// (a discriminated union defined in twenty-shared).
@ObjectType('AgentChatEvent')
export class InboxEventDTO {
  @Field(() => String, { nullable: true })
  threadId: string | null;

  @Field(() => GraphQLJSON)
  event: Record<string, unknown>;
}
