/* @license Enterprise */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { JsonContains, type Repository } from 'typeorm';

import { BILLING_SUBSCRIPTION_STATE_LOCK_OPTIONS } from 'src/engine/core-modules/billing/constants/billing-subscription-state-lock-options.constant';
import { BillingPriceEntity } from 'src/engine/core-modules/billing/entities/billing-price.entity';
import { BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { BillingUsageType } from 'src/engine/core-modules/billing/enums/billing-usage-type.enum';
import { StripePriceService } from 'src/engine/core-modules/billing/stripe/services/stripe-price.service';
import { StripeProductService } from 'src/engine/core-modules/billing/stripe/services/stripe-product.service';
import { buildBillingSuspendedSeatProductLockKey } from 'src/engine/core-modules/billing/utils/build-billing-suspended-seat-product-lock-key.util';
import { buildSuspendedSeatStripePriceParamsOrThrow } from 'src/engine/core-modules/billing/utils/build-suspended-seat-stripe-price-params-or-throw.util';
import { buildSuspendedSeatStripeProductId } from 'src/engine/core-modules/billing/utils/build-suspended-seat-stripe-product-id.util';
import { findSuspendedSeatPriceOrThrow } from 'src/engine/core-modules/billing/utils/find-suspended-seat-price-or-throw.util';
import { transformStripePriceToDatabasePrice } from 'src/engine/core-modules/billing/utils/transform-stripe-price-to-database-price.util';
import { transformStripeProductToDatabaseProduct } from 'src/engine/core-modules/billing/utils/transform-stripe-product-to-database-product.util';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';

@Injectable()
export class BillingSuspendedSeatPriceService {
  constructor(
    private readonly stripeProductService: StripeProductService,
    private readonly stripePriceService: StripePriceService,
    private readonly cacheLockService: CacheLockService,
    @InjectRepository(BillingProductEntity)
    private readonly billingProductRepository: Repository<BillingProductEntity>,
    @InjectRepository(BillingPriceEntity)
    private readonly billingPriceRepository: Repository<BillingPriceEntity>,
  ) {}

  async getOrCreateSuspendedSeatPriceId(
    fullSeatPriceId: string,
  ): Promise<string> {
    const existingPrice = await this.findActivePrice(fullSeatPriceId);

    if (isDefined(existingPrice)) {
      return existingPrice.stripePriceId;
    }

    const { billingProduct: fullSeatProduct } =
      await this.billingPriceRepository.findOneOrFail({
        where: { stripePriceId: fullSeatPriceId },
        relations: ['billingProduct'],
      });

    assertIsDefinedOrThrow(fullSeatProduct);

    return await this.createPrice({ fullSeatPriceId, fullSeatProduct });
  }

  private async findActivePrice(
    fullSeatPriceId: string,
  ): Promise<BillingPriceEntity | undefined> {
    const linkedPrices = await this.billingPriceRepository.find({
      where: { active: true, metadata: JsonContains({ fullSeatPriceId }) },
      relations: ['billingProduct'],
    });

    return findSuspendedSeatPriceOrThrow({ fullSeatPriceId, linkedPrices });
  }

  private async createPrice({
    fullSeatPriceId,
    fullSeatProduct,
  }: {
    fullSeatPriceId: string;
    fullSeatProduct: BillingProductEntity;
  }): Promise<string> {
    const { planKey } = fullSeatProduct.metadata;

    assertIsDefinedOrThrow(planKey);

    const stripeProductId = buildSuspendedSeatStripeProductId(
      fullSeatProduct.stripeProductId,
    );

    return await this.cacheLockService.withLock(
      async () => {
        const stripeProduct =
          await this.stripeProductService.getOrCreateProduct({
            id: stripeProductId,
            name: `${fullSeatProduct.name} - Suspended seat`,
            metadata: {
              planKey,
              productKey: BillingProductKey.SUSPENDED_SEAT,
              priceUsageBased: BillingUsageType.LICENSED,
            },
          });

        const existingStripePrices =
          await this.stripePriceService.getPricesByProductId(stripeProductId);

        const suspendedSeatStripePrice =
          existingStripePrices.find(
            ({ active, metadata }) =>
              active && metadata.fullSeatPriceId === fullSeatPriceId,
          ) ??
          (await this.stripePriceService.createPrice(
            buildSuspendedSeatStripePriceParamsOrThrow({
              stripeProductId,
              fullSeatPrice:
                await this.stripePriceService.getPriceByPriceId(
                  fullSeatPriceId,
                ),
            }),
          ));

        await this.billingProductRepository.upsert(
          transformStripeProductToDatabaseProduct(stripeProduct),
          { conflictPaths: ['stripeProductId'] },
        );

        await this.billingPriceRepository.upsert(
          transformStripePriceToDatabasePrice(suspendedSeatStripePrice),
          { conflictPaths: ['stripePriceId'] },
        );

        return suspendedSeatStripePrice.id;
      },
      buildBillingSuspendedSeatProductLockKey(stripeProductId),
      BILLING_SUBSCRIPTION_STATE_LOCK_OPTIONS,
    );
  }
}
