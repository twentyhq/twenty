import { createHash } from 'crypto';

// Hosts may cache a resource by URI, so the URI carries every input of the linked script
export const computeFrontComponentMcpAppDocumentChecksum = ({
  runtimeChecksum,
  builtComponentChecksum,
  sharedDependenciesChecksum,
  sdkClientChecksums,
}: {
  runtimeChecksum: string;
  builtComponentChecksum: string;
  sharedDependenciesChecksum: string | null;
  sdkClientChecksums: { core: string | null; metadata: string } | null;
}): string =>
  createHash('sha256')
    .update(
      JSON.stringify([
        runtimeChecksum,
        builtComponentChecksum,
        sharedDependenciesChecksum,
        sdkClientChecksums,
      ]),
    )
    .digest('hex')
    .slice(0, 32);
