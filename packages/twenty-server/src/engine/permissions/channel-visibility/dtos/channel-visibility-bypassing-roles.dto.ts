import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('ChannelVisibilityBypassingRoles')
export class ChannelVisibilityBypassingRolesDTO {
  @Field(() => Boolean)
  isAdminRoleIncluded: boolean;

  @Field(() => Int)
  otherRoleCount: number;
}
