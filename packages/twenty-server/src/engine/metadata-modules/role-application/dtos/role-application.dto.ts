import { Field, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@ObjectType('RoleApplication')
export class RoleApplicationDTO {
  @Field(() => UUIDScalarType, { nullable: false })
  id: string;

  @Field(() => UUIDScalarType, { nullable: false })
  roleId: string;

  @Field(() => UUIDScalarType, { nullable: false })
  authorizedApplicationId: string;

  @Field(() => UUIDScalarType, { nullable: false })
  authorizedApplicationUniversalIdentifier: string;

  @Field({ nullable: false })
  canAccessApplication: boolean;

  @Field({ nullable: false })
  canAccessAllPermissionFlags: boolean;
}
