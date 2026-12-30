/* @license Enterprise */

import { Field, ObjectType } from '@nestjs/graphql';

import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { BillingSeatType } from 'src/engine/core-modules/billing/enums/billing-seat-type.enum';

@ObjectType()
export class BillingProductMetadata {
  @Field(() => BillingPlanKey, { nullable: true })
  planKey?: BillingPlanKey;

  @Field(() => BillingProductKey)
  productKey: BillingProductKey;

  @Field(() => BillingSeatType, { nullable: true })
  seatType?: BillingSeatType;

  // Superseded packaging: still billable for the subscriptions on it, never sold again.
  @Field(() => String, { nullable: true })
  isLegacy?: string;

  workspaceCreditsPerSeat?: string;

  // Application keys are app:<applicationUniversalIdentifier>; see parsePlanApplicationBillingOrThrow.
  [key: string]: string | undefined;
}
