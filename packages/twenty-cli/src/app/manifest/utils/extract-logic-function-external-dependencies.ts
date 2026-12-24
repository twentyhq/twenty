import { pathExists, readJson } from '@/app/fs-utils';
import path from 'path';
import { parseLogicFunctionExternalDependencies } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

type PackageJsonWithExternalDependencies = {
  logicFunctionExternalDependencies?: unknown;
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
};

const PACKAGES_PROVIDED_BY_TWENTY = ['twenty-sdk', 'twenty-client-sdk'];

export const extractLogicFunctionExternalDependencies = async (
  appPath: string,
): Promise<{
  externalDependencies?: string[];
  errors: string[];
  warnings: string[];
}> => {
  const packageJsonPath = path.join(appPath, 'package.json');

  if (!(await pathExists(packageJsonPath))) {
    return { errors: [], warnings: [] };
  }

  const packageJson =
    await readJson<PackageJsonWithExternalDependencies>(packageJsonPath);
  const installablePackageNames = Object.keys({
    ...packageJson.dependencies,
    ...packageJson.optionalDependencies,
  }).filter(
    (packageName) => !PACKAGES_PROVIDED_BY_TWENTY.includes(packageName),
  );
  const { dependencies, errors } = parseLogicFunctionExternalDependencies(
    packageJson.logicFunctionExternalDependencies,
  );

  if (!isDefined(dependencies)) {
    return {
      errors,
      warnings:
        errors.length === 0 && installablePackageNames.length > 0
          ? [
              'package.json has no "logicFunctionExternalDependencies", so the server installs every package under "dependencies" before running logic functions. Declare the packages that must exist on disk at run time, or [] when the bundle needs none.',
            ]
          : [],
    };
  }

  const undeclaredPackageErrors = dependencies
    .filter((dependency) => !installablePackageNames.includes(dependency))
    .map(
      (dependency) =>
        `Logic function external dependency "${dependency}" must be listed under "dependencies" in package.json`,
    );

  return undeclaredPackageErrors.length > 0
    ? { errors: undeclaredPackageErrors, warnings: [] }
    : { externalDependencies: dependencies, errors: [], warnings: [] };
};
