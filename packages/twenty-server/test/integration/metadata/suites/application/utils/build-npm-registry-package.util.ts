import { createHash } from 'crypto';

import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';

type RegistryVersionMetadata = {
  name: string | null;
  version: string;
  dist: { tarball: string; integrity?: string };
};

export const computeNpmIntegrity = (contents: Buffer | string): string =>
  `sha512-${createHash('sha512').update(contents).digest('base64')}`;

export type StubbedRegistryPackage = {
  tarballUrl: string;
  tarballBuffer: Buffer;
  metadata: RegistryVersionMetadata;
};

// Builds the registry metadata and tarball a stubbed npm registry serves for
// one package version. Overrides let a test forge the mismatches the install
// path must reject: a metadata or package.json name that is not the requested
// package, a manifest identifier that is not the registration's, an
// integrity that is not the tarball's (null for a registry that gives none),
// or a metadata or package.json version that is not the requested one.
export const buildNpmRegistryPackage = async ({
  registryBaseUrl,
  packageName,
  version,
  manifestJson,
  packageJsonName = packageName,
  metadataName = packageName,
  metadataVersion = version,
  metadataIntegrity,
  packageJsonVersion = version,
}: {
  registryBaseUrl: string;
  packageName: string;
  version: string;
  manifestJson: string;
  packageJsonName?: string;
  metadataName?: string | null;
  metadataVersion?: string;
  metadataIntegrity?: string | null;
  packageJsonVersion?: string;
}): Promise<StubbedRegistryPackage> => {
  const tarballBuffer = await createAppTarball({
    'manifest.json': manifestJson,
    'package.json': JSON.stringify({
      name: packageJsonName,
      version: packageJsonVersion,
    }),
  });

  const integrity =
    metadataIntegrity === undefined
      ? computeNpmIntegrity(tarballBuffer)
      : metadataIntegrity;
  const unscopedName = packageName.split('/').pop() ?? packageName;
  const tarballUrl = `${registryBaseUrl}/${packageName}/-/${unscopedName}-${version}.tgz`;

  return {
    tarballUrl,
    tarballBuffer,
    metadata: {
      name: metadataName,
      version: metadataVersion,
      dist: {
        tarball: tarballUrl,
        ...(integrity === null ? {} : { integrity }),
      },
    },
  };
};
