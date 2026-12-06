import { readFile } from 'fs/promises';
import { join } from 'path';

import { isPlainObject } from 'twenty-shared/utils';

const getPackageName = (specifier: string) => {
  const segments = specifier.split('/');

  return specifier.startsWith('@')
    ? segments.slice(0, 2).join('/')
    : segments[0];
};

const readInstalledPackageJson = async (
  directory: string,
  packageName: string,
): Promise<unknown> => {
  try {
    return JSON.parse(
      await readFile(
        join(directory, 'node_modules', packageName, 'package.json'),
        'utf8',
      ),
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined;
    }

    throw error;
  }
};

// Without an explicit exports map there is nothing to check here, so the build resolves the specifier.
export const isExportedByInstalledPackage = async ({
  directory,
  specifier,
}: {
  directory: string;
  specifier: string;
}): Promise<boolean> => {
  const packageName = getPackageName(specifier);
  const packageJson = await readInstalledPackageJson(directory, packageName);

  if (!isPlainObject(packageJson) || !isPlainObject(packageJson.exports)) {
    return true;
  }

  const exportedSubpaths = Object.keys(packageJson.exports);

  if (
    !exportedSubpaths.some((subpath) => subpath.startsWith('.')) ||
    exportedSubpaths.some((subpath) => subpath.includes('*'))
  ) {
    return true;
  }

  return exportedSubpaths.includes(`.${specifier.slice(packageName.length)}`);
};
