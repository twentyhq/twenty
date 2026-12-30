import { Field, ObjectType } from '@nestjs/graphql';

import graphqlTypeJson from 'graphql-type-json';
import { type InputJsonSchema } from 'twenty-shared/logic-function';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@ObjectType('EventMetadata')
export class EventMetadataDTO {
  @Field(() => UUIDScalarType)
  id: string;

  @Field(() => UUIDScalarType)
  universalIdentifier: string;

  @Field(() => UUIDScalarType)
  applicationId: string;

  @Field()
  name: string;

  @Field()
  label: string;

  @Field(() => String, { nullable: true })
  description: string | null;

  @Field(() => String, { nullable: true })
  icon: string | null;

  @Field(() => graphqlTypeJson)
  schema: InputJsonSchema;

  @Field({ description: 'Whether triggers can listen to it at all' })
  supportsTriggers: boolean;

  @Field({
    description: 'Whether the caller may add a trigger that listens to it',
  })
  canStartTrigger: boolean;
}
