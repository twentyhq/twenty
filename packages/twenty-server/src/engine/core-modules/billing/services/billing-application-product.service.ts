/* @license Enterprise */

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { In, IsNull, Not, Repository } from 'typeorm';

import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { APPLICATION_PRICE_INTERVALS } from 'src/engine/core-modules/billing/constants/application-price-intervals.constant';
import { BILLING_SUBSCRIPTION_STATE_LOCK_OPTIONS } from 'src/engine/core-modules/billing/constants/billing-subscription-state-lock-options.constant';
import { BillingPriceEntity } from 'src/engine/core-modules/billing/entities/billing-price.entity';
import { BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { type BillingApplicationConnectedAccountOwnerDTO } from 'src/engine/core-modules/billing/dtos/billing-application-connected-account-owner.dto';
import { type BillingApplicationInclusionDTO } from 'src/engine/core-modules/billing/dtos/billing-application-inclusion.dto';
import { type BillingSubscriptionItemEntity } from 'src/engine/core-modules/billing/entities/billing-subscription-item.entity';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { BillingUsageType } from 'src/engine/core-modules/billing/enums/billing-usage-type.enum';
import { BillingSeatService } from 'src/engine/core-modules/billing/services/billing-seat.service';
import { StripePriceService } from 'src/engine/core-modules/billing/stripe/services/stripe-price.service';
import { StripeProductService } from 'src/engine/core-modules/billing/stripe/services/stripe-product.service';
import { type AdditionalConnectedAccount } from 'src/engine/core-modules/billing/types/additional-connected-account.type';
import { type SubscribedPlanApplicationBilling } from 'src/engine/core-modules/billing/types/subscribed-plan-application-billing.type';
import { type TargetApplicationProduct } from 'src/engine/core-modules/billing/types/target-application-product.type';
import { getConnectedAccountPricedApplicationIds } from 'src/engine/core-modules/billing/utils/get-connected-account-priced-application-ids.util';
import { hasEveryIntervalPrice } from 'src/engine/core-modules/billing/utils/has-every-interval-price.util';
import { buildApplicationStripePriceParams } from 'src/engine/core-modules/billing/utils/build-application-stripe-price-params.util';
import { buildApplicationStripeProductId } from 'src/engine/core-modules/billing/utils/build-application-stripe-product-id.util';
import { buildBillingApplicationInclusions } from 'src/engine/core-modules/billing/utils/build-billing-application-inclusions.util';
import { buildBillingApplicationProductLockKey } from 'src/engine/core-modules/billing/utils/build-billing-application-product-lock-key.util';
import {
  collectDeclaredApplicationPrices,
  type DeclaredApplicationPrice,
} from 'src/engine/core-modules/billing/utils/collect-declared-application-prices.util';
import {
  computeConnectedAccountCountsPerMember,
  type ConnectedAccountCount,
} from 'src/engine/core-modules/billing/utils/compute-connected-account-counts-per-member.util';
import { computeApplicationPriceQuantity } from 'src/engine/core-modules/billing/utils/compute-application-price-quantity.util';
import { isBaseProductSubscriptionItem } from 'src/engine/core-modules/billing/utils/is-base-product-subscription-item.util';
import { getPlanApplicationBillingOrThrow } from 'src/engine/core-modules/billing/utils/get-plan-application-billing-or-throw.util';
import { transformStripePriceToDatabasePrice } from 'src/engine/core-modules/billing/utils/transform-stripe-price-to-database-price.util';
import { transformStripeProductToDatabaseProduct } from 'src/engine/core-modules/billing/utils/transform-stripe-product-to-database-product.util';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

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
    subscribedStripeProductIds = [],
    additionalConnectedAccount,
  }: {
    workspaceId: string;
    subscribedStripeProductIds?: string[];
    additionalConnectedAccount?: AdditionalConnectedAccount;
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

    const connectedAccountCounts =
      await this.countConnectedAccountsByApplicationAndMember({
        workspaceId,
        applicationIds: getConnectedAccountPricedApplicationIds(declaredPrices),
        excludedConnectedAccountId:
          additionalConnectedAccount?.reconnectingConnectedAccountId,
      });

    const repairedCatalogEntries = await Promise.all(
      catalogEntries.map(async (catalogEntry) => {
        if (
          isDefined(catalogEntry.billingProduct) ||
          !subscribedStripeProductIds.includes(catalogEntry.stripeProductId)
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

        const connectedAccountCountsPerMember =
          declaredPrice.price.per === 'CONNECTED_ACCOUNT'
            ? computeConnectedAccountCountsPerMember({
                applicationId: declaredPrice.applicationId,
                connectedAccountCounts,
                additionalConnectedAccount,
              })
            : undefined;

        const quantity = computeApplicationPriceQuantity({
          price: declaredPrice.price,
          workspaceMemberCount,
          connectedAccountCount: (connectedAccountCountsPerMember ?? []).reduce(
            (total, connectedAccountCount) => total + connectedAccountCount,
            0,
          ),
        });

        if (quantity <= 0) {
          return [];
        }

        return [
          {
            applicationUniversalIdentifier:
              declaredPrice.applicationUniversalIdentifier,
            applicationPriceUniversalIdentifier:
              declaredPrice.price.universalIdentifier,
            billingProduct,
            quantity,
            connectedAccountCountsPerMember,
          },
        ];
      },
    );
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

    const connectedAccountCounts =
      await this.countConnectedAccountsByApplicationAndMember({
        workspaceId,
        applicationIds: [
          ...new Set(applicationIdByBillingSubscriptionItemId.values()),
        ],
      });

    return [...applicationIdByBillingSubscriptionItemId].flatMap(
      ([billingSubscriptionItemId, applicationId]) =>
        connectedAccountCounts
          .filter((count) => count.applicationId === applicationId)
          .map(({ userWorkspaceId, connectedAccountCount }) => ({
            billingSubscriptionItemId,
            userWorkspaceId,
            connectedAccountCount,
          })),
    );
  }

  async findInclusions({
    workspaceId,
    subscribedPlanApplicationBilling,
    billingSubscriptionItems,
  }: {
    workspaceId: string;
    subscribedPlanApplicationBilling: SubscribedPlanApplicationBilling | null;
    billingSubscriptionItems: Pick<
      BillingSubscriptionItemEntity,
      'id' | 'quantity' | 'billingProduct'
    >[];
  }): Promise<BillingApplicationInclusionDTO[]> {
    const baseBillingProduct = billingSubscriptionItems.find(
      isBaseProductSubscriptionItem,
    )?.billingProduct;

    if (!isDefined(baseBillingProduct)) {
      return [];
    }

    const declaredPrices = await this.findDeclaredPrices(workspaceId);

    if (!isNonEmptyArray(declaredPrices)) {
      return [];
    }

    return buildBillingApplicationInclusions({
      declaredPrices,
      workspaceMemberCount:
        await this.billingSeatService.countWorkspaceMembers(workspaceId),
      connectedAccountCounts:
        await this.countConnectedAccountsByApplicationAndMember({
          workspaceId,
          applicationIds:
            getConnectedAccountPricedApplicationIds(declaredPrices),
        }),
      planApplicationBillingByApplicationUniversalIdentifier:
        getPlanApplicationBillingOrThrow({
          subscribedPlanApplicationBilling,
          baseBillingProduct,
        }),
      billingSubscriptionItems,
    });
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

  private async countConnectedAccountsByApplicationAndMember({
    workspaceId,
    applicationIds,
    excludedConnectedAccountId,
  }: {
    workspaceId: string;
    applicationIds: string[];
    excludedConnectedAccountId?: string;
  }): Promise<ConnectedAccountCount[]> {
    if (!isNonEmptyArray(applicationIds)) {
      return [];
    }

    const rows = await this.connectedAccountRepository
      .createQueryBuilder('connectedAccount')
      .select('connectedAccount.applicationId', 'applicationId')
      .addSelect('connectedAccount.userWorkspaceId', 'userWorkspaceId')
      .addSelect('COUNT(*)', 'count')
      .where({
        workspaceId,
        applicationId: In(applicationIds),
        archivedAt: IsNull(),
        ...(isDefined(excludedConnectedAccountId) && {
          id: Not(excludedConnectedAccountId),
        }),
      })
      .groupBy('connectedAccount.applicationId')
      .addGroupBy('connectedAccount.userWorkspaceId')
      .getRawMany<{
        applicationId: string;
        userWorkspaceId: string;
        count: string;
      }>();

    return rows.map(({ applicationId, userWorkspaceId, count }) => ({
      applicationId,
      userWorkspaceId,
      connectedAccountCount: Number(count),
    }));
  }

  private async findCatalogEntries(
    declaredPrices: DeclaredApplicationPrice[],
  ): Promise<
    {
      declaredPrice: DeclaredApplicationPrice;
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
  }: DeclaredApplicationPrice): Promise<BillingProductEntity> {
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
