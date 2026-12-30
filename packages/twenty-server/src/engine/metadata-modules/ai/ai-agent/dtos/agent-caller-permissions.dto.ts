import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType('AgentCallerPermissions')
export class AgentCallerPermissionsDTO {
  @Field()
  canUpdate: boolean;

  @Field()
  canDelete: boolean;

  @Field()
  canRun: boolean;

  @Field()
  canShare: boolean;
}
