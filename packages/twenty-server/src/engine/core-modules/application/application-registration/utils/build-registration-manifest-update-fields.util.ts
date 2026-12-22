import { type ApplicationManifest } from 'twenty-shared/application';

import { type ApplicationRegistrationGalleryImage } from 'src/engine/core-modules/application/application-registration/types/application-registration-gallery-image.type';
import { fromManifestApplicationToRegistrationFields } from 'src/engine/core-modules/application/application-registration/utils/from-manifest-application-to-registration-fields.util';

// Gallery fileIds are kept for unchanged paths so a metadata refresh cannot
// drop already stored assets.
export const buildRegistrationManifestUpdateFields = ({
  manifestApplication,
  existingGalleryImages,
  shouldKeepRegistrationBillingPrices,
}: {
  manifestApplication: Partial<ApplicationManifest> | undefined;
  existingGalleryImages: ApplicationRegistrationGalleryImage[] | null;
  shouldKeepRegistrationBillingPrices: boolean;
}) => {
  const { billingPrices, ...manifestFields } =
    fromManifestApplicationToRegistrationFields(manifestApplication);

  // Once prices are edited on the registration, the manifest only seeds a registration that has none stored.
  const registrationFields = {
    ...manifestFields,
    ...(shouldKeepRegistrationBillingPrices ? {} : { billingPrices }),
  };

  const existingFileIdByPath = new Map(
    (existingGalleryImages ?? []).map(({ path, fileId }) => [path, fileId]),
  );

  return {
    ...registrationFields,
    galleryImages: registrationFields.galleryImages.map((galleryImage) => ({
      ...galleryImage,
      fileId: existingFileIdByPath.get(galleryImage.path) ?? null,
    })),
  };
};
