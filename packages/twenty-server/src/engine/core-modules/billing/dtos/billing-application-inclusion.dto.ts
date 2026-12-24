/* @license Enterprise */

import { Field, Int, ObjectType } from '@nestjs/graphql';

import { type ApplicationBillingPrice } from 'twenty-shared/application';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ApplicationBillingPriceUnitEnum } from 'src/engine/core-modules/application/dtos/application-billing-price-unit.enum';

@ObjectType('BillingApplicationInclusion')
export class BillingApplicationInclusionDTO {
  @Field(() => UUIDScalarType, { nullable: true })
  billingSubscriptionItemId: string | null;

  @Field(() => UUIDScalarType)
  applicationId: string;

  @Field(() => String)
  applicationName: string;

  @Field(() => String)
  priceUniversalIdentifier: string;

  @Field(() => ApplicationBillingPriceUnitEnum, { nullable: true })
  pricePer: ApplicationBillingPrice['per'] | null;

  @Field(() => Int)
  freeQuantity: number;

  @Field(() => Int)
  includedInPlanQuantity: number;
}
