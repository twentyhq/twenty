import { Field, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@ObjectType('InboxThreadTypingEvent')
export class InboxThreadTypingEventDTO {
  @Field(() => UUIDScalarType)
  threadId: string;

  @Field(() => UUIDScalarType)
  workspaceMemberId: string;
}
