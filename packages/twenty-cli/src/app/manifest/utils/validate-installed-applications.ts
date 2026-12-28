import { type InstalledApplicationManifest } from 'twenty-shared/application';

import { getDuplicateValues } from '@/app/manifest/utils/manifest-validation-helpers';

export const validateInstalledApplications = (
  installedApplications: InstalledApplicationManifest[],
): string[] =>
  getDuplicateValues(
    installedApplications.map(({ universalIdentifier }) =>
      universalIdentifier.toLowerCase(),
    ),
  ).map(
    (universalIdentifier) =>
      `Application ${universalIdentifier} is declared more than once with defineInstalledApplication`,
  );
