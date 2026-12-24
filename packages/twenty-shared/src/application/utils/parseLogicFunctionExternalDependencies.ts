import { isNonEmptyArray, isString } from '@sniptt/guards';

import { isDefined } from '@/utils/validation/isDefined';

const NPM_PACKAGE_NAME_REGEX =
  /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;

export const PACKAGES_PROVIDED_BY_TWENTY = ['twenty-client-sdk', 'twenty-sdk'];

export const parseLogicFunctionExternalDependencies = (
  declaredDependencies: unknown,
): { dependencies?: string[]; errors: string[] } => {
  if (!isDefined(declaredDependencies)) {
    return { errors: [] };
  }

  if (!Array.isArray(declaredDependencies)) {
    return {
      errors: [
        '"logicFunctionExternalDependencies" in package.json must be an array of package names',
      ],
    };
  }

  const errors: string[] = [];
  const seenDependencies = new Set<string>();

  for (const dependency of declaredDependencies) {
    if (
      !isString(dependency) ||
      !NPM_PACKAGE_NAME_REGEX.test(dependency) ||
      dependency.includes('..')
    ) {
      errors.push(
        `Logic function external dependency ${JSON.stringify(dependency)} must be an npm package name`,
      );
      continue;
    }

    if (PACKAGES_PROVIDED_BY_TWENTY.includes(dependency)) {
      errors.push(
        `Logic function external dependency "${dependency}" is provided by Twenty and cannot be declared`,
      );
      continue;
    }

    if (seenDependencies.has(dependency)) {
      errors.push(
        `Logic function external dependency "${dependency}" is declared twice`,
      );
      continue;
    }

    seenDependencies.add(dependency);
  }

  return isNonEmptyArray(errors)
    ? { errors }
    : { dependencies: [...seenDependencies].sort(), errors: [] };
};
