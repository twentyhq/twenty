import { createHash } from 'crypto';

// Keys the linked script cache, so it covers every input of the link step
export const computeFrontComponentMcpAppScriptChecksum = ({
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
