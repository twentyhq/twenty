import { Field, ObjectType } from '@nestjs/graphql';

import { type HTTPMethod } from 'twenty-shared/types';

@ObjectType('TriggerRouteSettings')
export class TriggerRouteSettingsDTO {
  @Field(() => String, {
    nullable: true,
    description: 'Null for a workflow, which is called at its own address',
  })
  path?: string;

  @Field(() => [String])
  httpMethods: HTTPMethod[];

  @Field()
  isAuthRequired: boolean;

  @Field(() => [String], { nullable: true })
  forwardedRequestHeaders?: string[];
}
