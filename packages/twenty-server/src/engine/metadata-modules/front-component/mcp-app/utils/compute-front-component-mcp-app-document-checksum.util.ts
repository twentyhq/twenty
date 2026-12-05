import { createHash } from 'crypto';

import { FRONT_COMPONENT_MCP_APP_RUNTIME_CHECKSUM } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-runtime-checksum.constant';

// Hosts may cache a resource by URI, so the URI carries every input of the linked script
export const computeFrontComponentMcpAppDocumentChecksum = ({
  builtComponentChecksum,
  sharedDependenciesChecksum,
  sdkClientChecksums,
}: {
  builtComponentChecksum: string;
  sharedDependenciesChecksum: string | null;
  sdkClientChecksums: { core: string | null; metadata: string } | null;
}): string =>
  createHash('sha256')
    .update(
      JSON.stringify([
        FRONT_COMPONENT_MCP_APP_RUNTIME_CHECKSUM,
        builtComponentChecksum,
        sharedDependenciesChecksum,
        sdkClientChecksums,
      ]),
    )
    .digest('hex')
    .slice(0, 32);
