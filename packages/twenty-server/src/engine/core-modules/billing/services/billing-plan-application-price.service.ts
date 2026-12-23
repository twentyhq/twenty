/* @license Enterprise */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isNonEmptyArray } from 'twenty-shared/utils';
import { In, Repository } from 'typeorm';

import { ApplicationRegistrationBillingService } from 'src/engine/core-modules/application/application-registration-billing/application-registration-billing.service';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { toApplicationBillingPriceDtos } from 'src/engine/core-modules/application/utils/to-application-billing-price-dtos.util';
import { type BillingPlanApplicationPriceDTO } from 'src/engine/core-modules/billing/dtos/billing-plan-application-price.dto';
import { BillingPlanService } from 'src/engine/core-modules/billing/services/billing-plan.service';
import { collectPlanApplicationPriceInclusions } from 'src/engine/core-modules/billing/utils/collect-plan-application-price-inclusions.util';

@Injectable()
export class BillingPlanApplicationPriceService {
  constructor(
    @InjectRepository(ApplicationRegistrationEntity)
    private readonly applicationRegistrationRepository: Repository<ApplicationRegistrationEntity>,
    private readonly applicationRegistrationBillingService: ApplicationRegistrationBillingService,
    private readonly billingPlanService: BillingPlanService,
  ) {}

  async findPlanApplicationPrices(): Promise<BillingPlanApplicationPriceDTO[]> {
    const inclusions = collectPlanApplicationPriceInclusions(
      await this.billingPlanService.listPlans(),
    );

    if (!isNonEmptyArray(inclusions)) {
      return [];
    }

    const registrations = await this.applicationRegistrationRepository.find({
      where: {
        universalIdentifier: In([
          ...new Set(
            inclusions.map(
              ({ applicationUniversalIdentifier }) =>
                applicationUniversalIdentifier,
            ),
          ),
        ]),
      },
      select: {
        id: true,
        universalIdentifier: true,
        name: true,
        billingPrices: true,
        manifest: true,
        ownerWorkspaceId: true,
      },
      order: { name: 'ASC' },
    });

    const planApplicationPricesByRegistration = await Promise.all(
      registrations.map(async (registration) => {
        const billingPrices =
          await this.applicationRegistrationBillingService.resolveBillingPrices(
            {
              registration,
              manifestBillingPrices:
                registration.manifest?.application?.billing?.prices,
            },
          );

        return toApplicationBillingPriceDtos(billingPrices).map((price) => ({
          applicationUniversalIdentifier: registration.universalIdentifier,
          applicationName: registration.name,
          price,
          planInclusions: inclusions.filter(
            ({ applicationUniversalIdentifier, priceUniversalIdentifier }) =>
              applicationUniversalIdentifier ===
                registration.universalIdentifier &&
              priceUniversalIdentifier === price.universalIdentifier,
          ),
        }));
      }),
    );

    return planApplicationPricesByRegistration
      .flat()
      .filter(({ planInclusions }) => isNonEmptyArray(planInclusions));
  }
}
