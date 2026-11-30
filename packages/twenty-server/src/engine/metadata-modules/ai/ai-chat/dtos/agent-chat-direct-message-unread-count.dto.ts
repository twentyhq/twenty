import { Field, Int, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@ObjectType('AgentChatDirectMessageUnreadCount')
export class AgentChatDirectMessageUnreadCountDTO {
  @Field(() => UUIDScalarType)
  threadId: string;

  @Field(() => Int)
  unreadMessageCount: number;
}
