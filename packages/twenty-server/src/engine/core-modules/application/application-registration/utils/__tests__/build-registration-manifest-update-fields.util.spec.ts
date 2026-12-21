import { type ApplicationBillingPrice } from 'twenty-shared/application';

import { buildRegistrationManifestUpdateFields } from 'src/engine/core-modules/application/application-registration/utils/build-registration-manifest-update-fields.util';

describe('buildRegistrationManifestUpdateFields', () => {
  it('should keep stored fileIds for gallery paths that did not change', () => {
    const result = buildRegistrationManifestUpdateFields({
      manifestApplication: {
        universalIdentifier: 'my-app',
        galleryImages: ['images/kept.png', 'images/new.png'],
      },
      existingGalleryImages: [
        { path: 'images/kept.png', fileId: 'file-kept' },
        { path: 'images/removed.png', fileId: 'file-removed' },
      ],
    });

    expect(result.galleryImages).toEqual([
      { path: 'images/kept.png', fileId: 'file-kept' },
      { path: 'images/new.png', fileId: null },
    ]);
  });

  it('should copy the billing prices declared by the manifest', () => {
    const price: ApplicationBillingPrice = {
      universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003051',
      label: 'Per connected account',
      type: 'RECURRING',
      billingPeriod: 'MONTHLY',
      amountCents: 700,
      per: 'CONNECTED_ACCOUNT',
    };

    const result = buildRegistrationManifestUpdateFields({
      manifestApplication: {
        universalIdentifier: 'my-app',
        billing: { prices: [price] },
      },
      existingGalleryImages: null,
    });

    expect(result.billingPrices).toEqual([price]);
  });

  it('should handle a missing manifest application and no stored images', () => {
    const result = buildRegistrationManifestUpdateFields({
      manifestApplication: undefined,
      existingGalleryImages: null,
    });

    expect(result.galleryImages).toEqual([]);
    expect(result.logo).toBeNull();
    expect(result.billingPrices).toEqual([]);
  });
});
