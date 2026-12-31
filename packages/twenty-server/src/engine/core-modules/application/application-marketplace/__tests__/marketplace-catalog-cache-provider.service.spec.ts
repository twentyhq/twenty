import { BUNDLED_APPLICATIONS } from 'src/engine/core-modules/application/application-bundled/constants/bundled-applications.constant';
import { MarketplaceCatalogCacheProviderService } from 'src/engine/core-modules/application/application-marketplace/marketplace-catalog-cache-provider.service';
import { type ApplicationVersionValidationService } from 'src/engine/core-modules/application/application-package/application-version-validation.service';
import { type ApplicationRegistrationVariableService } from 'src/engine/core-modules/application/application-registration-variable/application-registration-variable.service';
import {
  type ApplicationRegistrationCatalogCard,
  type ApplicationRegistrationService,
} from 'src/engine/core-modules/application/application-registration/application-registration.service';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';

const UNKNOWN_UNIVERSAL_IDENTIFIER = '9c34256f-fecf-5369-a39f-f4a4b9539fd4';

const buildCatalogCard = (
  overrides: Pick<
    ApplicationRegistrationCatalogCard,
    'universalIdentifier' | 'sourceType'
  >,
): ApplicationRegistrationCatalogCard => ({
  id: overrides.universalIdentifier,
  name: 'App',
  sourcePackage: null,
  isListed: true,
  description: null,
  author: null,
  category: null,
  logoUrl: null,
  requiredServerVersionRange: null,
  hasMcpServers: true,
  ...overrides,
});

const computeListedIdentifiers = async (
  catalogCards: ApplicationRegistrationCatalogCard[],
) => {
  const provider = new MarketplaceCatalogCacheProviderService(
    {
      findManyCatalogCards: async () => catalogCards,
    } as unknown as ApplicationRegistrationService,
    {
      isConfiguredBatch: async () => new Map(),
    } as unknown as ApplicationRegistrationVariableService,
    {
      validateManyServerCompatibilities: async (ranges: unknown[]) =>
        ranges.map(() => ({ compatible: true })),
    } as unknown as ApplicationVersionValidationService,
  );

  return Object.keys(await provider.computeForCache());
};

describe('MarketplaceCatalogCacheProviderService', () => {
  it('should hide a bundled app this server no longer ships', async () => {
    const shippedUniversalIdentifier =
      BUNDLED_APPLICATIONS[0].manifest.application.universalIdentifier;

    expect(
      await computeListedIdentifiers([
        buildCatalogCard({
          universalIdentifier: shippedUniversalIdentifier,
          sourceType: ApplicationRegistrationSourceType.BUNDLED,
        }),
        buildCatalogCard({
          universalIdentifier: UNKNOWN_UNIVERSAL_IDENTIFIER,
          sourceType: ApplicationRegistrationSourceType.BUNDLED,
        }),
      ]),
    ).toEqual([shippedUniversalIdentifier]);
  });

  it('should keep an npm app the server does not bundle', async () => {
    expect(
      await computeListedIdentifiers([
        buildCatalogCard({
          universalIdentifier: UNKNOWN_UNIVERSAL_IDENTIFIER,
          sourceType: ApplicationRegistrationSourceType.NPM,
        }),
      ]),
    ).toEqual([UNKNOWN_UNIVERSAL_IDENTIFIER]);
  });
});
