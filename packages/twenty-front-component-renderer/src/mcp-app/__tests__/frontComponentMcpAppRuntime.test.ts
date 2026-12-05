/**
 * @jest-environment node
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { buildFrontComponentMcpAppRuntime } from '../../../scripts/front-component-mcp-app/build-front-component-mcp-app-runtime';

// Regenerate with `npx nx run twenty-front-component-renderer:mcp-app:generate`
it('keeps the runtime the server links into MCP App documents aligned with its source', async () => {
  const generatedRuntime = JSON.parse(
    readFileSync(
      resolve(
        __dirname,
        '../../../../twenty-server/src/engine/metadata-modules/front-component/mcp-app/constants/generated/front-component-mcp-app-runtime.json',
      ),
      'utf8',
    ),
  );

  expect(await buildFrontComponentMcpAppRuntime()).toEqual(generatedRuntime);
}, 30000);
