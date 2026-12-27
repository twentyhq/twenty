import { computeNpmIntegrity } from 'test/integration/metadata/suites/application/utils/compute-npm-integrity.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';

type RegistryVersionMetadata = {
  name: string | null;
  version: string;
  dist: { tarball: string; integrity?: string; shasum?: string };
};

export type StubbedRegistryPackage = {
  tarballUrl: string;
  tarballBuffer: Buffer;
  metadata: RegistryVersionMetadata;
};

// Each override forges a mismatch the install must reject; a null integrity is a registry giving none
export const buildNpmRegistryPackage = async ({
  registryBaseUrl,
  packageName,
  version,
  manifestJson,
  packageJsonName = packageName,
  metadataName = packageName,
  metadataVersion = version,
  metadataIntegrity,
  metadataShasum,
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
  metadataShasum?: string;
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
        ...(metadataShasum === undefined ? {} : { shasum: metadataShasum }),
      },
    },
  };
};
