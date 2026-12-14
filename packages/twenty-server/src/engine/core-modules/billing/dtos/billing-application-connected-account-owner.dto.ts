/* @license Enterprise */

import { Field, Int, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@ObjectType('BillingApplicationConnectedAccountOwner')
export class BillingApplicationConnectedAccountOwnerDTO {
  @Field(() => UUIDScalarType)
  billingSubscriptionItemId: string;

  @Field(() => UUIDScalarType)
  userWorkspaceId: string;

  @Field(() => Int)
  connectedAccountCount: number;
}
