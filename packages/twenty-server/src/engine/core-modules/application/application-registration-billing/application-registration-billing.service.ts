import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { omitApplicationBillingPriceTerms } from 'src/engine/core-modules/application/utils/omit-application-billing-price-terms.util';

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
  ) {}

  // Without an owner nobody can edit the stored prices, so the manifest stays the source.
  areBillingPricesManagedOnRegistration({
    billingPrices,
    ownerWorkspaceId,
  }: RegistrationBillingPriceSource): boolean {
    return isDefined(billingPrices) && isDefined(ownerWorkspaceId);
  }

  resolveBillingPrices({
    registration,
    manifestBillingPrices,
  }: {
    registration: RegistrationBillingPriceSource;
    manifestBillingPrices: ApplicationBillingPrice[] | undefined;
  }): ApplicationBillingPrice[] | undefined {
    return this.areBillingPricesManagedOnRegistration(registration)
      ? (registration.billingPrices ?? undefined)
      : omitApplicationBillingPriceTerms(manifestBillingPrices);
  }

  resolveBillingOperationAmounts({
    billingOperationAmounts,
    ownerWorkspaceId,
  }: Pick<
    ApplicationRegistrationEntity,
    'billingOperationAmounts' | 'ownerWorkspaceId'
  >): BillingOperationAmounts | null {
    return isDefined(ownerWorkspaceId) ? billingOperationAmounts : null;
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
