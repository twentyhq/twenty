import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isNonEmptyString } from '@sniptt/guards';
import { Repository } from 'typeorm';

import { BillingPriceEntity } from 'src/engine/core-modules/billing/entities/billing-price.entity';
import { BillingSubscriptionItemEntity } from 'src/engine/core-modules/billing/entities/billing-subscription-item.entity';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';
import { type BillingApplicationSubscriptionItemRow } from 'src/engine/core-modules/billing/types/billing-application-subscription-item-row.type';

@Injectable()
export class BillingApplicationSubscriptionService {
  constructor(
    @InjectRepository(BillingSubscriptionItemEntity)
    private readonly billingSubscriptionItemRepository: Repository<BillingSubscriptionItemEntity>,
  ) {}

  async findOngoingSubscriptionItems({
    applicationUniversalIdentifier,
    workspaceId,
  }: {
    applicationUniversalIdentifier: string;
    workspaceId?: string;
  }): Promise<BillingApplicationSubscriptionItemRow[]> {
    const queryBuilder = this.billingSubscriptionItemRepository
      .createQueryBuilder('item')
      .select('subscription.workspaceId', 'workspaceId')
      .addSelect('subscription.status', 'status')
      .addSelect(
        "product.metadata ->> 'applicationPriceUniversalIdentifier'",
        'priceUniversalIdentifier',
      )
      .addSelect('product.name', 'productName')
      .addSelect('item.quantity', 'quantity')
      .addSelect('price.unitAmount', 'unitAmount')
      .addSelect('price.interval', 'interval')
      .innerJoin('item.billingSubscription', 'subscription')
      .innerJoin('item.billingProduct', 'product')
      .leftJoin(
        BillingPriceEntity,
        'price',
        'price.stripePriceId = item.stripePriceId',
      )
      .where(
        "product.metadata ->> 'applicationUniversalIdentifier' = :applicationUniversalIdentifier",
        { applicationUniversalIdentifier },
      )
      .andWhere('subscription.status IN (:...statuses)', {
        statuses: [
          SubscriptionStatus.Active,
          SubscriptionStatus.PastDue,
          SubscriptionStatus.Trialing,
        ],
      });

    if (isNonEmptyString(workspaceId)) {
      queryBuilder.andWhere('subscription.workspaceId = :workspaceId', {
        workspaceId,
      });
    }

    return queryBuilder.getRawMany<BillingApplicationSubscriptionItemRow>();
  }
}
