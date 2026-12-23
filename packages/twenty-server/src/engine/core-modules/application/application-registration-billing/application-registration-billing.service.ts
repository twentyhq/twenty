import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { omitApplicationBillingPriceTerms } from 'src/engine/core-modules/application/utils/omit-application-billing-price-terms.util';
import { getSellablePlanKeys } from 'src/engine/core-modules/billing/utils/get-sellable-plan-keys.util';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

type BillingOperationAmounts = NonNullable<
  ApplicationRegistrationEntity['billingOperationAmounts']
>;

type RegistrationBillingPriceSource = Pick<
  ApplicationRegistrationEntity,
  'billingPrices' | 'ownerWorkspaceId'
>;

@Injectable()
export class ApplicationRegistrationBillingService {
  constructor(
    @InjectRepository(ApplicationRegistrationEntity)
    private readonly applicationRegistrationRepository: Repository<ApplicationRegistrationEntity>,
    private readonly featureFlagService: FeatureFlagService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  // The plans a price set per plan has to cover; none on a server that does not bill
  findSellablePlanKeys(): string[] {
    return this.twentyConfigService.isBillingEnabled()
      ? getSellablePlanKeys(this.twentyConfigService.get('BILLING_PLANS'))
      : [];
  }

  // The flag is only turned on for an owner whose stored prices were reconciled with its manifest.
  async areBillingPricesManagedOnRegistration({
    billingPrices,
    ownerWorkspaceId,
  }: RegistrationBillingPriceSource): Promise<boolean> {
    return (
      isDefined(billingPrices) &&
      (await this.isRegistrationPricingEnabled(ownerWorkspaceId))
    );
  }

  async resolveBillingPrices({
    registration,
    manifestBillingPrices,
  }: {
    registration: RegistrationBillingPriceSource;
    manifestBillingPrices: ApplicationBillingPrice[] | undefined;
  }): Promise<ApplicationBillingPrice[] | undefined> {
    return (await this.areBillingPricesManagedOnRegistration(registration))
      ? (registration.billingPrices ?? undefined)
      : omitApplicationBillingPriceTerms(manifestBillingPrices);
  }

  async resolveBillingOperationAmounts({
    billingOperationAmounts,
    ownerWorkspaceId,
  }: Pick<
    ApplicationRegistrationEntity,
    'billingOperationAmounts' | 'ownerWorkspaceId'
  >): Promise<BillingOperationAmounts | null> {
    return isDefined(billingOperationAmounts) &&
      (await this.isRegistrationPricingEnabled(ownerWorkspaceId))
      ? billingOperationAmounts
      : null;
  }

  private async isRegistrationPricingEnabled(
    ownerWorkspaceId: string | null,
  ): Promise<boolean> {
    return (
      isDefined(ownerWorkspaceId) &&
      (await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_APPLICATION_REGISTRATION_PRICING_ENABLED,
        ownerWorkspaceId,
      ))
    );
  }

  // For callers that only hold the manifest billing: the full registration row can be large
  async resolveBillingPricesByRegistrationId({
    applicationRegistrationId,
    manifestBillingPrices,
  }: {
    applicationRegistrationId: string;
    manifestBillingPrices: ApplicationBillingPrice[] | undefined;
  }): Promise<ApplicationBillingPrice[] | undefined> {
    const registration = await this.applicationRegistrationRepository.findOne({
      where: { id: applicationRegistrationId },
      select: { id: true, billingPrices: true, ownerWorkspaceId: true },
    });

    if (!isDefined(registration)) {
      return omitApplicationBillingPriceTerms(manifestBillingPrices);
    }

    return this.resolveBillingPrices({ registration, manifestBillingPrices });
  }
}
