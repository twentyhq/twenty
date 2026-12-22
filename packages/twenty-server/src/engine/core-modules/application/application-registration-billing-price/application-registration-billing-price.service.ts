import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';

type RegistrationBillingPriceSource = Pick<
  ApplicationRegistrationEntity,
  'billingPrices' | 'ownerWorkspaceId'
>;

@Injectable()
export class ApplicationRegistrationBillingPriceService {
  constructor(
    @InjectRepository(ApplicationRegistrationEntity)
    private readonly applicationRegistrationRepository: Repository<ApplicationRegistrationEntity>,
    private readonly featureFlagService: FeatureFlagService,
  ) {}

  // The flag is only turned on for an owner whose stored prices were reconciled with its manifest.
  async areBillingPricesManagedOnRegistration({
    billingPrices,
    ownerWorkspaceId,
  }: RegistrationBillingPriceSource): Promise<boolean> {
    return (
      isDefined(billingPrices) &&
      isDefined(ownerWorkspaceId) &&
      (await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_APPLICATION_REGISTRATION_PRICING_ENABLED,
        ownerWorkspaceId,
      ))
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
      : manifestBillingPrices;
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
      return manifestBillingPrices;
    }

    return this.resolveBillingPrices({ registration, manifestBillingPrices });
  }
}
