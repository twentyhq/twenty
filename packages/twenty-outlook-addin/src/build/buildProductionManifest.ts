import { doNotTranslate } from 'twenty-shared/i18n';

import { DEV_ADDIN_ORIGIN } from '../constants/DEV_ADDIN_ORIGIN';
import { PRODUCTION_MANIFEST_ID } from '../constants/PRODUCTION_MANIFEST_ID';

const MANIFEST_ID_PATTERN = /<Id>[^<]+<\/Id>/;

const getAddinOriginOrThrow = (addinUrl: string): string => {
  let url: URL;

  try {
    url = new URL(addinUrl);
  } catch {
    throw new Error(doNotTranslate(`ADDIN_URL is not a URL: ${addinUrl}`));
  }

  // Pages and assets are served from the root, and Outlook only loads HTTPS add-ins
  if (url.protocol !== 'https:' || url.pathname !== '/') {
    throw new Error(
      doNotTranslate(
        `ADDIN_URL must be an HTTPS origin without a path, such as https://outlook.twenty.com: ${addinUrl}`,
      ),
    );
  }

  return url.origin;
};

// The checked-in manifest targets the dev server; a hosted build swaps its origin and id
export const buildProductionManifest = ({
  manifest,
  addinUrl,
}: {
  manifest: string;
  addinUrl: string;
}): string => {
  const addinOrigin = getAddinOriginOrThrow(addinUrl);

  if (
    !manifest.includes(DEV_ADDIN_ORIGIN) ||
    !MANIFEST_ID_PATTERN.test(manifest)
  ) {
    throw new Error(
      doNotTranslate(
        `manifest.xml no longer contains ${DEV_ADDIN_ORIGIN} and an <Id>: update buildProductionManifest`,
      ),
    );
  }

  return manifest
    .replaceAll(DEV_ADDIN_ORIGIN, addinOrigin)
    .replace(MANIFEST_ID_PATTERN, `<Id>${PRODUCTION_MANIFEST_ID}</Id>`);
};
