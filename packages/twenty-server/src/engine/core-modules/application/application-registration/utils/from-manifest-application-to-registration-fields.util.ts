import { type ApplicationManifest } from 'twenty-shared/application';

import { getApplicationAuthorDisplayName } from 'src/engine/core-modules/application/application-registration/utils/get-application-author-display-name.util';
import { type ApplicationRegistrationGalleryImage } from 'src/engine/core-modules/application/application-registration/types/application-registration-gallery-image.type';
import { omitApplicationBillingPriceTerms } from 'src/engine/core-modules/application/utils/omit-application-billing-price-terms.util';
import { toGalleryImagePaths } from 'src/engine/core-modules/application/application-registration/utils/to-gallery-image-paths.util';

export const fromManifestApplicationToRegistrationFields = (
  application: Partial<ApplicationManifest> | undefined,
) => ({
  logo: application?.logo ?? application?.logoUrl ?? null,
  description: application?.description ?? null,
  author: getApplicationAuthorDisplayName(application?.author),
  category: application?.category ?? null,
  websiteUrl: application?.websiteUrl ?? null,
  aboutDescription: application?.aboutDescription ?? null,
  pricingDescription: application?.billing?.description ?? null,
  billingPrices:
    omitApplicationBillingPriceTerms(application?.billing?.prices) ?? [],
  termsUrl: application?.termsUrl ?? null,
  emailSupport: application?.emailSupport ?? null,
  issueReportUrl: application?.issueReportUrl ?? null,
  galleryImages: toGalleryImagePaths(application).map(
    (path): ApplicationRegistrationGalleryImage => ({ path, fileId: null }),
  ),
});
