import { Field, ObjectType } from '@nestjs/graphql';

import { type TriggerDatabaseEventAction } from 'twenty-shared/application';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@ObjectType('TriggerDatabaseEventSettings')
export class TriggerDatabaseEventSettingsDTO {
  @Field(() => UUIDScalarType, {
    nullable: true,
    description: 'Null for a trigger that listens to every object',
  })
  objectMetadataId?: string | null;

  @Field(() => String, {
    nullable: true,
    description: 'Null for a trigger that listens to every action',
  })
  action?: TriggerDatabaseEventAction;

  @Field(() => [UUIDScalarType], { nullable: true })
  watchedFieldMetadataIds?: string[];

  @Field(() => Boolean, { nullable: true })
  batchMode?: boolean;

  @Field(() => String, { nullable: true })
  condition?: string;
}
