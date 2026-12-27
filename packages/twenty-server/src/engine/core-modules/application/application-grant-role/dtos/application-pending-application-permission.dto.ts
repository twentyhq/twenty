import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType('ApplicationPendingApplicationPermission')
export class ApplicationPendingApplicationPermissionDTO {
  @Field()
  applicationUniversalIdentifier: string;

  @Field()
  canAccessApplication: boolean;

  @Field()
  canAccessAllPermissionFlags: boolean;
}
