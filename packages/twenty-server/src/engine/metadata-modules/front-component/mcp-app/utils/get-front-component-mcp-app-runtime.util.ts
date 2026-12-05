import { createHash } from 'crypto';
import * as fs from 'fs/promises';
import { join } from 'path';

import { ASSET_PATH } from 'src/constants/assets-path';
import { type FrontComponentMcpAppRuntime } from 'src/engine/metadata-modules/front-component/mcp-app/types/front-component-mcp-app-runtime.type';

const RUNTIME_FILE_PATH = join(
  ASSET_PATH,
  'engine/metadata-modules/front-component/mcp-app/generated/front-component-mcp-app-runtime.json',
);

// Read on first use so the server still boots when the runtime target has not run
let frontComponentMcpAppRuntime: FrontComponentMcpAppRuntime | undefined;

export const getFrontComponentMcpAppRuntime =
  async (): Promise<FrontComponentMcpAppRuntime> => {
    if (!frontComponentMcpAppRuntime) {
      const runtimeFile = await fs
        .readFile(RUNTIME_FILE_PATH, 'utf8')
        .catch((error: unknown) => {
          throw new Error(
            `The MCP App runtime could not be read (${error}), build it with \`npx nx run twenty-front-component-renderer:mcp-app:build\``,
          );
        });
      const { source, stylesheet } = JSON.parse(runtimeFile);

      frontComponentMcpAppRuntime = {
        source,
        stylesheet,
        checksum: createHash('sha256').update(runtimeFile).digest('hex'),
      };
    }

    return frontComponentMcpAppRuntime;
  };
