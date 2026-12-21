import { type ApplicationManifest } from 'twenty-shared/application';

import { type ApplicationRegistrationGalleryImage } from 'src/engine/core-modules/application/application-registration/types/application-registration-gallery-image.type';
import { fromManifestApplicationToRegistrationFields } from 'src/engine/core-modules/application/application-registration/utils/from-manifest-application-to-registration-fields.util';

// Gallery fileIds are kept for unchanged paths so a metadata refresh cannot
// drop already stored assets.
export const buildRegistrationManifestUpdateFields = ({
  manifestApplication,
  existingGalleryImages,
}: {
  manifestApplication: Partial<ApplicationManifest> | undefined;
  existingGalleryImages: ApplicationRegistrationGalleryImage[] | null;
}) => {
  // Prices are seeded from the manifest at creation, then edited on the registration.
  const { billingPrices: _billingPrices, ...registrationFields } =
    fromManifestApplicationToRegistrationFields(manifestApplication);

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
