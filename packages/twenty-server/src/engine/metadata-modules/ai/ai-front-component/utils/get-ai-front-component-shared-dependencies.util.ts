import { normalizeFrontComponentSharedDependencies } from 'twenty-shared/front-component-build';

import { AI_FRONT_COMPONENT_SHARED_DEPENDENCIES } from 'src/engine/metadata-modules/ai/ai-front-component/constants/ai-front-component-shared-dependencies.constant';
import { isExportedByInstalledPackage } from 'src/engine/metadata-modules/ai/ai-front-component/utils/is-exported-by-installed-package.util';

// A default entry point newer than the Workspace app's installed version is skipped, not a build failure.
export const getAiFrontComponentSharedDependencies = async ({
  declaredDependencies,
  installedPackageNames,
  resolveDirectory,
}: {
  declaredDependencies: string[];
  installedPackageNames: string[];
  resolveDirectory: string;
}): Promise<string[]> => {
  const installedDefaults = AI_FRONT_COMPONENT_SHARED_DEPENDENCIES.filter(
    (specifier) =>
      installedPackageNames.some(
        (packageName) =>
          specifier === packageName || specifier.startsWith(`${packageName}/`),
      ),
  );
  const isExported = await Promise.all(
    installedDefaults.map((specifier) =>
      isExportedByInstalledPackage({ directory: resolveDirectory, specifier }),
    ),
  );

  return normalizeFrontComponentSharedDependencies({
    dependencies: [
      ...declaredDependencies,
      ...installedDefaults.filter((_specifier, index) => isExported[index]),
    ],
  });
};
