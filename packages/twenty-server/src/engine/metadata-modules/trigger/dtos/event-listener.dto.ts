import { Field, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@ObjectType('EventListener')
export class EventListenerDTO {
  @Field(() => UUIDScalarType)
  triggerId: string;

  @Field(() => String, { nullable: true })
  name: string | null;

  @Field()
  isActive: boolean;

  @Field(() => UUIDScalarType, { nullable: true })
  logicFunctionId: string | null;

  @Field(() => UUIDScalarType, { nullable: true })
  agentId: string | null;

  @Field(() => UUIDScalarType, { nullable: true })
  workflowId: string | null;
}
