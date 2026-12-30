import { Field, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@ObjectType('TriggerAppEventSettings')
export class TriggerAppEventSettingsDTO {
  @Field(() => UUIDScalarType)
  eventUniversalIdentifier: string;

  @Field(() => UUIDScalarType, { nullable: true })
  connectedAccountId?: string;

  @Field(() => String, { nullable: true })
  condition?: string;
}
