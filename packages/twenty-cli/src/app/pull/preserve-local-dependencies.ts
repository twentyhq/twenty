import { isPlainObject } from 'twenty-shared/utils';

const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
];

const getDependencies = (
  packageJson: Record<string, unknown>,
  field: string,
): Record<string, unknown> => {
  const dependencies = packageJson[field];

  return isPlainObject(dependencies) ? dependencies : {};
};

export const preserveLocalDependencies = ({
  content,
  existingContent,
}: {
  content: string;
  existingContent: string;
}): string => {
  const remotePackageJson: Record<string, unknown> = JSON.parse(content);
  const localPackageJson: Record<string, unknown> = JSON.parse(existingContent);
  const remotePackageNames = new Set(
    DEPENDENCY_FIELDS.flatMap((field) =>
      Object.keys(getDependencies(remotePackageJson, field)),
    ),
  );
  let hasPreservedDependencies = false;

  for (const field of DEPENDENCY_FIELDS) {
    const preservedDependencies = Object.entries(
      getDependencies(localPackageJson, field),
    ).filter(
      ([packageName]) =>
        !remotePackageNames.has(packageName) &&
        (field === 'devDependencies' || packageName === 'twenty-sdk'),
    );

    if (preservedDependencies.length === 0) {
      continue;
    }

    remotePackageJson[field] = {
      ...getDependencies(remotePackageJson, field),
      ...Object.fromEntries(preservedDependencies),
    };
    hasPreservedDependencies = true;
  }

  return hasPreservedDependencies
    ? `${JSON.stringify(remotePackageJson, null, 2)}\n`
    : content;
};
