import { isDefined } from 'twenty-shared/utils';
import { PACKAGES_PROVIDED_BY_TWENTY } from 'twenty-shared/application';

const LOCAL_DEPENDENCY_PROTOCOLS = ['workspace:', 'link:', 'portal:', 'file:'];

const DEPENDENCY_SECTIONS = ['dependencies', 'optionalDependencies'] as const;

const isInstallableDependency = ([packageName, versionRange]: [
  string,
  string,
]): boolean =>
  !PACKAGES_PROVIDED_BY_TWENTY.includes(packageName) &&
  !LOCAL_DEPENDENCY_PROTOCOLS.some((protocol) =>
    versionRange.startsWith(protocol),
  );

// twenty-sdk is build-time only and twenty-client-sdk is injected at runtime,
// so neither is resolved by the layer install; lifecycle scripts are not needed
// to populate node_modules. Both are dropped from the app-supplied manifest.
export const sanitizeApplicationPackageJson = ({
  packageJsonContent,
  logicFunctionExternalDependencies,
}: {
  packageJsonContent: string;
  logicFunctionExternalDependencies: string[] | null;
}): string => {
  const { scripts: _scripts, ...packageJson } = JSON.parse(
    packageJsonContent,
  ) as {
    scripts?: Record<string, string>;
    dependencies?: Record<string, string>;
    optionalDependencies?: Record<string, string>;
  };

  for (const section of DEPENDENCY_SECTIONS) {
    const sectionDependencies = packageJson[section];

    if (isDefined(sectionDependencies)) {
      packageJson[section] = Object.fromEntries(
        Object.entries(sectionDependencies).filter(
          ([packageName, versionRange]) =>
            isInstallableDependency([packageName, versionRange]) &&
            (!isDefined(logicFunctionExternalDependencies) ||
              logicFunctionExternalDependencies.includes(packageName)),
        ),
      );
    }
  }

  return `${JSON.stringify(packageJson, null, 2)}\n`;
};
