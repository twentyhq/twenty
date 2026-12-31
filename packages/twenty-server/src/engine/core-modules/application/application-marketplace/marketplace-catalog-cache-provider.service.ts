import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { CoreEntityCache } from 'src/engine/core-entity-cache/decorators/core-entity-cache.decorator';
import { CoreEntityCacheProvider } from 'src/engine/core-entity-cache/interfaces/core-entity-cache-provider.service';
import { findBundledApplication } from 'src/engine/core-modules/application/application-bundled/utils/find-bundled-application.util';
import { MARKETPLACE_FEATURED_APPLICATIONS } from 'src/engine/core-modules/application/application-marketplace/constants/marketplace-featured-applications.constant';
import { MarketplaceAppDTO } from 'src/engine/core-modules/application/application-marketplace/dtos/marketplace-app.dto';
import { ApplicationVersionValidationService } from 'src/engine/core-modules/application/application-package/application-version-validation.service';
import { ApplicationRegistrationVariableService } from 'src/engine/core-modules/application/application-registration-variable/application-registration-variable.service';
import {
  type ApplicationRegistrationCatalogCard,
  ApplicationRegistrationService,
} from 'src/engine/core-modules/application/application-registration/application-registration.service';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';

const FEATURED_POSITION_BY_UNIVERSAL_IDENTIFIER = new Map(
  MARKETPLACE_FEATURED_APPLICATIONS.map(({ universalIdentifier, position }) => [
    universalIdentifier,
    position,
  ]),
);

const compareCatalogCards = (
  cardA: ApplicationRegistrationCatalogCard,
  cardB: ApplicationRegistrationCatalogCard,
): number => {
  const positionA =
    FEATURED_POSITION_BY_UNIVERSAL_IDENTIFIER.get(cardA.universalIdentifier) ??
    Number.POSITIVE_INFINITY;
  const positionB =
    FEATURED_POSITION_BY_UNIVERSAL_IDENTIFIER.get(cardB.universalIdentifier) ??
    Number.POSITIVE_INFINITY;

  if (positionA !== positionB) {
    return positionA - positionB;
  }

  return cardA.name.trim().localeCompare(cardB.name.trim(), undefined, {
    sensitivity: 'base',
  });
};

@Injectable()
@CoreEntityCache('marketplaceCatalog')
export class MarketplaceCatalogCacheProviderService extends CoreEntityCacheProvider<
  Record<string, MarketplaceAppDTO>
> {
  constructor(
    private readonly applicationRegistrationService: ApplicationRegistrationService,
    private readonly applicationRegistrationVariableService: ApplicationRegistrationVariableService,
    private readonly applicationVersionValidationService: ApplicationVersionValidationService,
  ) {
    super();
  }

  async computeForCache(): Promise<Record<string, MarketplaceAppDTO>> {
    const catalogCards =
      await this.applicationRegistrationService.findManyCatalogCards();
    // A bundled app dropped from this server keeps its registration, but can no longer be installed
    const registrations = catalogCards.filter(
      ({ sourceType, universalIdentifier }) =>
        sourceType !== ApplicationRegistrationSourceType.BUNDLED ||
        isDefined(findBundledApplication(universalIdentifier)),
    );

    if (registrations.length === 0) {
      return {};
    }

    const configuredStatuses =
      await this.applicationRegistrationVariableService.isConfiguredBatch(
        registrations.map((registration) => registration.id),
      );

    const configuredRegistrations = registrations.filter(
      (registration) => configuredStatuses.get(registration.id) ?? true,
    );

    const serverCompatibilities =
      await this.applicationVersionValidationService.validateManyServerCompatibilities(
        configuredRegistrations.map(
          (registration) =>
            registration.requiredServerVersionRange ?? undefined,
        ),
      );

    return configuredRegistrations
      .filter((_registration, index) => serverCompatibilities[index].compatible)
      .sort(compareCatalogCards)
      .reduce<Record<string, MarketplaceAppDTO>>(
        (accumulator, registration) => {
          accumulator[registration.universalIdentifier] =
            this.toMarketplaceAppDTO(registration);

          return accumulator;
        },
        {},
      );
  }

  private toMarketplaceAppDTO(
    catalogCard: ApplicationRegistrationCatalogCard,
  ): MarketplaceAppDTO {
    return {
      id: catalogCard.universalIdentifier,
      name: catalogCard.name,
      description: catalogCard.description ?? '',
      author: catalogCard.author ?? '',
      category: catalogCard.category ?? '',
      logoUrl: catalogCard.logoUrl ?? undefined,
      sourcePackage: catalogCard.sourcePackage ?? undefined,
      isListed: catalogCard.isListed,
      hasMcpServers: catalogCard.hasMcpServers,
    };
  }
}
