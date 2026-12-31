import { Field, ObjectType } from '@nestjs/graphql';

import GraphQLJSON from 'graphql-type-json';
import { type TriggerTargetSettings } from 'twenty-shared/application';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { TriggerSettingsUnion } from 'src/engine/metadata-modules/trigger/dtos/trigger-settings.union';
import { GraphqlTriggerType } from 'src/engine/metadata-modules/trigger/enums/graphql-trigger-type.enum';
import { type AuthorableTriggerType } from 'src/engine/metadata-modules/trigger/types/authorable-trigger-type.type';

@ObjectType('Trigger')
export class TriggerDTO {
  @Field(() => UUIDScalarType)
  id: string;

  @Field(() => UUIDScalarType)
  universalIdentifier: string;

  @Field(() => UUIDScalarType)
  applicationId: string;

  @Field(() => GraphqlTriggerType)
  type: AuthorableTriggerType;

  @Field()
  isActive: boolean;

  @Field(() => UUIDScalarType, { nullable: true })
  logicFunctionId: string | null;

  @Field(() => UUIDScalarType, { nullable: true })
  agentId: string | null;

  @Field(() => UUIDScalarType, { nullable: true })
  workflowId: string | null;

  @Field(() => TriggerSettingsUnion)
  settings: typeof TriggerSettingsUnion;

  @Field(() => GraphQLJSON, {
    nullable: true,
    description:
      'How the target runs: instructions and conversation for an agent, null otherwise',
  })
  targetSettings: TriggerTargetSettings;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}
