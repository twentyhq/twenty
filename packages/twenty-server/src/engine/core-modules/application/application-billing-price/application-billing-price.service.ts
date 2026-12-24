import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type ApplicationBillingPriceDTO } from 'src/engine/core-modules/application/dtos/application-billing-price.dto';
import { type ApplicationPlanPriceInclusionDTO } from 'src/engine/core-modules/application/dtos/application-plan-price-inclusion.dto';
import { findActiveFlatApplicationByUniversalIdentifier } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-universal-identifier.util';
import { toApplicationBillingPriceDto } from 'src/engine/core-modules/application/utils/to-application-billing-price-dto.util';
import { toApplicationPlanPriceInclusionDto } from 'src/engine/core-modules/application/utils/to-application-plan-price-inclusion-dto.util';
import { BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { collectDeclaredApplicationPrices } from 'src/engine/core-modules/billing/utils/collect-declared-application-prices.util';
import { isBaseProductSubscriptionItem } from 'src/engine/core-modules/billing/utils/is-base-product-subscription-item.util';
import { getPlanApplicationBillingOrThrow } from 'src/engine/core-modules/billing/utils/get-plan-application-billing-or-throw.util';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class ApplicationBillingPriceService {
  constructor(
    private readonly twentyConfigService: TwentyConfigService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly billingSubscriptionService: BillingSubscriptionService,
  ) {}

  shouldShowApplicationPrices(): boolean {
    return this.twentyConfigService.isBillingEnabled();
  }

  async findConnectedAccountPrices({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<ApplicationBillingPriceDTO[]> {
    if (!this.shouldShowApplicationPrices()) {
      return [];
    }

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    const application = flatApplicationMaps.byId[applicationId];

    if (!isDefined(application)) {
      return [];
    }

    return collectDeclaredApplicationPrices({ applications: [application] })
      .filter(({ price }) => price.per === 'CONNECTED_ACCOUNT')
      .map(({ price }) => toApplicationBillingPriceDto(price));
  }

  // An installed application keeps the prices accepted at install, whatever the catalog says since
  async findInstalledApplicationPrices({
    workspaceId,
    applicationUniversalIdentifier,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
  }): Promise<ApplicationBillingPriceDTO[] | undefined> {
    if (!this.shouldShowApplicationPrices()) {
      return undefined;
    }

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    const application = findActiveFlatApplicationByUniversalIdentifier(
      flatApplicationMaps,
      applicationUniversalIdentifier,
    );

    if (!isDefined(application?.version)) {
      return undefined;
    }

    return collectDeclaredApplicationPrices({
      applications: [application],
    }).map(({ price }) => toApplicationBillingPriceDto(price));
  }

  async findPlanPriceInclusions({
    workspaceId,
    applicationUniversalIdentifier,
    billingPrices,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    billingPrices: ApplicationBillingPriceDTO[];
  }): Promise<ApplicationPlanPriceInclusionDTO[]> {
    if (
      !this.shouldShowApplicationPrices() ||
      !isNonEmptyArray(billingPrices)
    ) {
      return [];
    }

    const subscription =
      await this.billingSubscriptionService.getCurrentBillingSubscription({
        workspaceId,
      });

    const baseBillingProduct = subscription?.billingSubscriptionItems.find(
      isBaseProductSubscriptionItem,
    )?.billingProduct;

    if (!isDefined(subscription) || !isDefined(baseBillingProduct)) {
      return [];
    }

    const planApplicationPrices = getPlanApplicationBillingOrThrow({
      subscribedPlanApplicationBilling: subscription.planApplicationBilling,
      baseBillingProduct,
    }).get(applicationUniversalIdentifier)?.prices;

    return billingPrices.flatMap((billingPrice) => {
      const planApplicationPrice =
        planApplicationPrices?.[billingPrice.universalIdentifier];

      return isDefined(planApplicationPrice)
        ? [
            toApplicationPlanPriceInclusionDto({
              billingPrice,
              planApplicationPrice,
            }),
          ]
        : [];
    });
  }
}
