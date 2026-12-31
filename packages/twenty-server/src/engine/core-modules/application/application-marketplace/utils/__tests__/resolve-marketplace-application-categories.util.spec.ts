import { TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/application';

import { resolveMarketplaceApplicationCategories } from 'src/engine/core-modules/application/application-marketplace/utils/resolve-marketplace-application-categories.util';

describe('resolveMarketplaceApplicationCategories', () => {
  it('should place a first-party app published before categories existed', () => {
    expect(
      resolveMarketplaceApplicationCategories({
        universalIdentifier: TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.TELEGRAM,
        category: 'Communication',
        manifestApplication: { category: 'Communication' },
      }),
    ).toEqual(['Messaging channels', 'Talk to Twenty']);
  });

  it('should let the manifest categories win', () => {
    expect(
      resolveMarketplaceApplicationCategories({
        universalIdentifier: TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.TELEGRAM,
        category: null,
        manifestApplication: { categories: ['Productivity'] },
      }),
    ).toEqual(['Productivity']);
  });

  it('should resolve the legacy category of any other app', () => {
    expect(
      resolveMarketplaceApplicationCategories({
        universalIdentifier: '20202020-b759-4b27-9593-4d075aea79ed',
        category: 'Enrichment',
        manifestApplication: undefined,
      }),
    ).toEqual(['Data & enrichment']);
  });
});
