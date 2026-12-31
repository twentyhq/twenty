import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType('ViewCallerPermissions')
export class ViewCallerPermissionsDTO {
  @Field()
  canUpdate: boolean;

  @Field()
  canDelete: boolean;

  @Field()
  canShare: boolean;
}
