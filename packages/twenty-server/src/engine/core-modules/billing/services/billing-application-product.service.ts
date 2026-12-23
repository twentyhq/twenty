/* @license Enterprise */

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { type FindOptionsWhere, In, IsNull, Not, Repository } from 'typeorm';

import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { APPLICATION_PRICE_INTERVALS } from 'src/engine/core-modules/billing/constants/application-price-intervals.constant';
import { BILLING_SUBSCRIPTION_STATE_LOCK_OPTIONS } from 'src/engine/core-modules/billing/constants/billing-subscription-state-lock-options.constant';
import { BillingPriceEntity } from 'src/engine/core-modules/billing/entities/billing-price.entity';
import { BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { type BillingApplicationConnectedAccountOwnerDTO } from 'src/engine/core-modules/billing/dtos/billing-application-connected-account-owner.dto';
import { type BillingSubscriptionItemEntity } from 'src/engine/core-modules/billing/entities/billing-subscription-item.entity';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { BillingUsageType } from 'src/engine/core-modules/billing/enums/billing-usage-type.enum';
import { BillingSeatService } from 'src/engine/core-modules/billing/services/billing-seat.service';
import { StripePriceService } from 'src/engine/core-modules/billing/stripe/services/stripe-price.service';
import { StripeProductService } from 'src/engine/core-modules/billing/stripe/services/stripe-product.service';
import { type PlanTargetApplicationProduct } from 'src/engine/core-modules/billing/types/plan-target-application-product.type';
import { type TargetApplicationProduct } from 'src/engine/core-modules/billing/types/target-application-product.type';
import { applyApplicationPricePlanTerms } from 'src/engine/core-modules/billing/utils/apply-application-price-plan-terms.util';
import { hasEveryIntervalPrice } from 'src/engine/core-modules/billing/utils/has-every-interval-price.util';
import { buildApplicationStripePriceParams } from 'src/engine/core-modules/billing/utils/build-application-stripe-price-params.util';
import { buildApplicationStripeProductId } from 'src/engine/core-modules/billing/utils/build-application-stripe-product-id.util';
import { buildBillingApplicationProductLockKey } from 'src/engine/core-modules/billing/utils/build-billing-application-product-lock-key.util';
import {
  collectDeclaredApplicationPrices,
  type DeclaredApplicationPrice,
} from 'src/engine/core-modules/billing/utils/collect-declared-application-prices.util';
import { countApplicationPriceUnits } from 'src/engine/core-modules/billing/utils/count-application-price-units.util';
import {
  isSubscribedApplicationProduct,
  type SubscribedApplicationItem,
} from 'src/engine/core-modules/billing/utils/is-subscribed-application-product.util';
import { transformStripePriceToDatabasePrice } from 'src/engine/core-modules/billing/utils/transform-stripe-price-to-database-price.util';
import { transformStripeProductToDatabaseProduct } from 'src/engine/core-modules/billing/utils/transform-stripe-product-to-database-product.util';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

type ApplicationCatalogPrice = Pick<
  DeclaredApplicationPrice,
  'applicationUniversalIdentifier' | 'applicationName' | 'price'
>;

@Injectable()
export class BillingApplicationProductService {
  protected readonly logger = new Logger(BillingApplicationProductService.name);

  constructor(
    private readonly stripeProductService: StripeProductService,
    private readonly stripePriceService: StripePriceService,
    private readonly cacheLockService: CacheLockService,
    private readonly billingSeatService: BillingSeatService,
    @InjectRepository(BillingProductEntity)
    private readonly billingProductRepository: Repository<BillingProductEntity>,
    @InjectRepository(BillingPriceEntity)
    private readonly billingPriceRepository: Repository<BillingPriceEntity>,
    @InjectWorkspaceScopedRepository(ApplicationEntity)
    private readonly applicationRepository: WorkspaceScopedRepository<ApplicationEntity>,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
  ) {}

  async findTargetApplicationProducts({
    workspaceId,
    subscribedApplicationItems = [],
    additionalConnectedAccountApplicationId,
  }: {
    workspaceId: string;
    subscribedApplicationItems?: SubscribedApplicationItem[];
    additionalConnectedAccountApplicationId?: string;
  }): Promise<TargetApplicationProduct[]> {
    const declaredPrices = await this.findDeclaredPrices(workspaceId);

    if (!isNonEmptyArray(declaredPrices)) {
      return [];
    }

    const catalogEntries = await this.findCatalogEntries(declaredPrices);

    const workspaceMemberCount = declaredPrices.some(
      ({ price }) => price.per === 'WORKSPACE_MEMBER',
    )
      ? await this.billingSeatService.countWorkspaceMembers(workspaceId)
      : 0;

    const connectedAccountCountByApplicationId =
      await this.countConnectedAccountsByApplicationId({
        workspaceId,
        applicationIds: [
          ...new Set(
            declaredPrices
              .filter(({ price }) => price.per === 'CONNECTED_ACCOUNT')
              .map(({ applicationId }) => applicationId),
          ),
        ],
      });

    const repairedCatalogEntries = await Promise.all(
      catalogEntries.map(async (catalogEntry) => {
        if (
          isDefined(catalogEntry.billingProduct) ||
          !subscribedApplicationItems.some((applicationItem) =>
            isSubscribedApplicationProduct({
              applicationItem,
              applicationProduct: {
                applicationUniversalIdentifier:
                  catalogEntry.declaredPrice.applicationUniversalIdentifier,
                applicationPriceUniversalIdentifier:
                  catalogEntry.declaredPrice.price.universalIdentifier,
                stripeProductId: catalogEntry.stripeProductId,
              },
            }),
          )
        ) {
          return catalogEntry;
        }

        return {
          ...catalogEntry,
          billingProduct: await this.createProduct(catalogEntry.declaredPrice),
        };
      }),
    );

    return repairedCatalogEntries.flatMap(
      ({ declaredPrice, billingProduct }) => {
        if (!isDefined(billingProduct)) {
          this.logger.warn(
            `Application price ${declaredPrice.price.universalIdentifier} of workspace ${workspaceId} has no catalog entry yet`,
          );

          return [];
        }

        const unitCount = countApplicationPriceUnits({
          price: declaredPrice.price,
          workspaceMemberCount,
          connectedAccountCount:
            (connectedAccountCountByApplicationId.get(
              declaredPrice.applicationId,
            ) ?? 0) +
            (declaredPrice.applicationId ===
            additionalConnectedAccountApplicationId
              ? 1
              : 0),
        });

        // A price no plan bills is left out, so it never asks for a follow-up sync
        if (
          unitCount <=
          Math.min(
            declaredPrice.price.freeQuantity ?? 0,
            ...Object.values(declaredPrice.price.planOverrides ?? {}).map(
              ({ freeQuantity = 0 }) => freeQuantity,
            ),
          )
        ) {
          return [];
        }

        return [
          {
            applicationUniversalIdentifier:
              declaredPrice.applicationUniversalIdentifier,
            applicationPriceUniversalIdentifier:
              declaredPrice.price.universalIdentifier,
            applicationName: declaredPrice.applicationName,
            price: declaredPrice.price,
            unitCount,
            billingProduct,
          },
        ];
      },
    );
  }

  async resolvePlanTargetApplicationProducts({
    targetApplicationProducts,
    planKey,
  }: {
    targetApplicationProducts: TargetApplicationProduct[];
    planKey: string | undefined;
  }): Promise<PlanTargetApplicationProduct[]> {
    const planTargetApplicationProducts = applyApplicationPricePlanTerms({
      targetApplicationProducts,
      planKey,
    });

    // A plan amount is its own catalog product: the product identifier is derived from the amount
    const planAmountTargetApplicationProducts =
      planTargetApplicationProducts.filter(
        (planTargetApplicationProduct) =>
          buildApplicationStripeProductId(planTargetApplicationProduct) !==
          planTargetApplicationProduct.billingProduct.stripeProductId,
      );

    if (!isNonEmptyArray(planAmountTargetApplicationProducts)) {
      return planTargetApplicationProducts;
    }

    const planAmountCatalogEntries = await Promise.all(
      (await this.findCatalogEntries(planAmountTargetApplicationProducts)).map(
        async ({ declaredPrice, stripeProductId, billingProduct }) => ({
          stripeProductId,
          billingProduct:
            billingProduct ?? (await this.createProduct(declaredPrice)),
        }),
      ),
    );

    return planTargetApplicationProducts.map((planTargetApplicationProduct) => {
      const stripeProductId = buildApplicationStripeProductId(
        planTargetApplicationProduct,
      );

      return {
        ...planTargetApplicationProduct,
        billingProduct:
          planAmountCatalogEntries.find(
            (catalogEntry) => catalogEntry.stripeProductId === stripeProductId,
          )?.billingProduct ?? planTargetApplicationProduct.billingProduct,
      };
    });
  }

  async findConnectedAccountOwners({
    workspaceId,
    billingSubscriptionItems,
  }: {
    workspaceId: string;
    billingSubscriptionItems: Pick<
      BillingSubscriptionItemEntity,
      'id' | 'billingProduct'
    >[];
  }): Promise<BillingApplicationConnectedAccountOwnerDTO[]> {
    const connectedAccountPrices = (
      await this.findDeclaredPrices(workspaceId)
    ).filter(({ price }) => price.per === 'CONNECTED_ACCOUNT');

    const applicationIdByBillingSubscriptionItemId = new Map(
      billingSubscriptionItems.flatMap(({ id, billingProduct }) => {
        const declaredPrice = connectedAccountPrices.find(
          ({ applicationUniversalIdentifier, price }) =>
            applicationUniversalIdentifier ===
              billingProduct?.metadata.applicationUniversalIdentifier &&
            price.universalIdentifier ===
              billingProduct?.metadata.applicationPriceUniversalIdentifier,
        );

        return isDefined(declaredPrice)
          ? [[id, declaredPrice.applicationId] as const]
          : [];
      }),
    );

    if (applicationIdByBillingSubscriptionItemId.size === 0) {
      return [];
    }

    const rows = await this.connectedAccountRepository
      .createQueryBuilder('connectedAccount')
      .select('connectedAccount.applicationId', 'applicationId')
      .addSelect('connectedAccount.userWorkspaceId', 'userWorkspaceId')
      .addSelect('COUNT(*)', 'count')
      .where(
        this.buildBilledConnectedAccountWhere({
          workspaceId,
          applicationIds: [
            ...new Set(applicationIdByBillingSubscriptionItemId.values()),
          ],
        }),
      )
      .groupBy('connectedAccount.applicationId')
      .addGroupBy('connectedAccount.userWorkspaceId')
      .getRawMany<{
        applicationId: string;
        userWorkspaceId: string;
        count: string;
      }>();

    return [...applicationIdByBillingSubscriptionItemId].flatMap(
      ([billingSubscriptionItemId, applicationId]) =>
        rows
          .filter((row) => row.applicationId === applicationId)
          .map(({ userWorkspaceId, count }) => ({
            billingSubscriptionItemId,
            userWorkspaceId,
            connectedAccountCount: Number(count),
          })),
    );
  }

  async createMissingProducts(workspaceId: string): Promise<void> {
    const declaredPrices = await this.findDeclaredPrices(workspaceId);

    if (!isNonEmptyArray(declaredPrices)) {
      return;
    }

    const catalogEntries = await this.findCatalogEntries(declaredPrices);

    for (const { declaredPrice, billingProduct } of catalogEntries) {
      if (!isDefined(billingProduct)) {
        await this.createProduct(declaredPrice);
      }
    }
  }

  private async findDeclaredPrices(
    workspaceId: string,
  ): Promise<DeclaredApplicationPrice[]> {
    const applications = await this.applicationRepository.find(workspaceId, {
      where: { version: Not(IsNull()) },
    });

    return collectDeclaredApplicationPrices({ applications });
  }

  private buildBilledConnectedAccountWhere({
    workspaceId,
    applicationIds,
  }: {
    workspaceId: string;
    applicationIds: string[];
  }): FindOptionsWhere<ConnectedAccountEntity> {
    return {
      workspaceId,
      applicationId: In(applicationIds),
      archivedAt: IsNull(),
    };
  }

  private async countConnectedAccountsByApplicationId({
    workspaceId,
    applicationIds,
  }: {
    workspaceId: string;
    applicationIds: string[];
  }): Promise<Map<string, number>> {
    if (!isNonEmptyArray(applicationIds)) {
      return new Map();
    }

    const rows = await this.connectedAccountRepository
      .createQueryBuilder('connectedAccount')
      .select('connectedAccount.applicationId', 'applicationId')
      .addSelect('COUNT(*)', 'count')
      .where(
        this.buildBilledConnectedAccountWhere({ workspaceId, applicationIds }),
      )
      .groupBy('connectedAccount.applicationId')
      .getRawMany<{ applicationId: string; count: string }>();

    return new Map(
      rows.map(({ applicationId, count }) => [applicationId, Number(count)]),
    );
  }

  private async findCatalogEntries<
    TApplicationCatalogPrice extends ApplicationCatalogPrice,
  >(
    declaredPrices: TApplicationCatalogPrice[],
  ): Promise<
    {
      declaredPrice: TApplicationCatalogPrice;
      stripeProductId: string;
      billingProduct: BillingProductEntity | undefined;
    }[]
  > {
    const billingProducts = await this.billingProductRepository.find({
      where: {
        stripeProductId: In(
          declaredPrices.map(buildApplicationStripeProductId),
        ),
      },
      relations: ['billingPrices'],
    });

    return declaredPrices.map((declaredPrice) => {
      const stripeProductId = buildApplicationStripeProductId(declaredPrice);
      const billingProduct = billingProducts.find(
        (product) => product.stripeProductId === stripeProductId,
      );

      return {
        declaredPrice,
        stripeProductId,
        billingProduct: hasEveryIntervalPrice(billingProduct)
          ? billingProduct
          : undefined,
      };
    });
  }

  private async createProduct({
    applicationUniversalIdentifier,
    applicationName,
    price,
  }: ApplicationCatalogPrice): Promise<BillingProductEntity> {
    const stripeProductId = buildApplicationStripeProductId({
      applicationUniversalIdentifier,
      price,
    });

    return await this.cacheLockService.withLock(
      async () => {
        const stripeProduct =
          await this.stripeProductService.getOrCreateProduct({
            id: stripeProductId,
            name: `${applicationName} - ${price.label}`,
            description: price.description,
            metadata: {
              productKey: BillingProductKey.APPLICATION,
              priceUsageBased: BillingUsageType.LICENSED,
              applicationUniversalIdentifier,
              applicationPriceUniversalIdentifier: price.universalIdentifier,
            },
          });

        const existingStripePrices =
          await this.stripePriceService.getPricesByProductId(stripeProductId);

        const createdStripePrices = await Promise.all(
          APPLICATION_PRICE_INTERVALS.filter(
            (interval) =>
              !existingStripePrices.some(
                (stripePrice) =>
                  stripePrice.active &&
                  stripePrice.recurring?.interval === interval,
              ),
          ).map((interval) =>
            this.stripePriceService.createPrice(
              buildApplicationStripePriceParams({
                stripeProductId,
                price,
                interval,
              }),
            ),
          ),
        );

        await this.billingProductRepository.upsert(
          transformStripeProductToDatabaseProduct(stripeProduct),
          { conflictPaths: ['stripeProductId'] },
        );

        await this.billingPriceRepository.upsert(
          [...existingStripePrices, ...createdStripePrices].map(
            transformStripePriceToDatabasePrice,
          ),
          { conflictPaths: ['stripePriceId'] },
        );

        return await this.billingProductRepository.findOneOrFail({
          where: { stripeProductId },
          relations: ['billingPrices'],
        });
      },
      buildBillingApplicationProductLockKey(stripeProductId),
      BILLING_SUBSCRIPTION_STATE_LOCK_OPTIONS,
    );
  }
}
