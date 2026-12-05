import { createHash } from 'crypto';
import * as fs from 'fs/promises';
import { join } from 'path';

import { isDefined } from 'twenty-shared/utils';

import { ASSET_PATH } from 'src/constants/assets-path';
import {
  FrontComponentException,
  FrontComponentExceptionCode,
} from 'src/engine/metadata-modules/front-component/front-component.exception';
import { type FrontComponentMcpAppRuntime } from 'src/engine/metadata-modules/front-component/mcp-app/types/front-component-mcp-app-runtime.type';

const RUNTIME_FILE_PATH = join(
  ASSET_PATH,
  'engine/metadata-modules/front-component/mcp-app/generated/front-component-mcp-app-runtime.json',
);

// Read on first use so the server still boots when the runtime target has not run
let frontComponentMcpAppRuntime: FrontComponentMcpAppRuntime | undefined;

export const getFrontComponentMcpAppRuntimeOrThrow =
  async (): Promise<FrontComponentMcpAppRuntime> => {
    if (!isDefined(frontComponentMcpAppRuntime)) {
      const runtimeFile = await fs
        .readFile(RUNTIME_FILE_PATH, 'utf8')
        .catch((error: unknown) => {
          throw new FrontComponentException(
            `The MCP App runtime could not be read (${error}), build it with \`npx nx run twenty-front-component-renderer:mcp-app:build\``,
            FrontComponentExceptionCode.FRONT_COMPONENT_NOT_READY,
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
