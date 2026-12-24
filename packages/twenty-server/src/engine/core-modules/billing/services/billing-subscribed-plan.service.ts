/* @license Enterprise */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { In, Repository } from 'typeorm';

import type Stripe from 'stripe';

import { BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { type BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { type SubscribedPlanApplicationBilling } from 'src/engine/core-modules/billing/types/subscribed-plan-application-billing.type';
import { computeSubscribedPlanApplicationBilling } from 'src/engine/core-modules/billing/utils/compute-subscribed-plan-application-billing.util';

@Injectable()
export class BillingSubscribedPlanService {
  constructor(
    @InjectRepository(BillingProductEntity)
    private readonly billingProductRepository: Repository<BillingProductEntity>,
  ) {}

  async computePlanApplicationBilling({
    stripeSubscriptionItems,
    storedSubscription,
  }: {
    stripeSubscriptionItems: Stripe.SubscriptionItem[];
    storedSubscription: Pick<
      BillingSubscriptionEntity,
      'planApplicationBilling'
    > | null;
  }): Promise<SubscribedPlanApplicationBilling | null> {
    const billingProducts = await this.billingProductRepository.find({
      where: {
        stripeProductId: In(
          stripeSubscriptionItems.map(({ price }) => String(price.product)),
        ),
      },
    });

    return computeSubscribedPlanApplicationBilling({
      storedPlanApplicationBilling:
        storedSubscription?.planApplicationBilling ?? null,
      baseBillingProduct: billingProducts.find(
        ({ metadata }) =>
          metadata?.productKey === BillingProductKey.BASE_PRODUCT,
      ),
    });
  }
}
