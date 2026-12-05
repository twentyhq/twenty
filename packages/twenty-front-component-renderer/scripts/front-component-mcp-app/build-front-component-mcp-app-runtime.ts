import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import {
  buildFrontComponentDocumentScript,
  buildFrontComponentDocumentStylesheet,
} from '../front-component-document/buildFrontComponentDocumentAssets';

const OUTPUT_FILE = resolve(
  __dirname,
  '../../../twenty-server/src/engine/metadata-modules/front-component/mcp-app/generated/front-component-mcp-app-runtime.json',
);

// The server links this module into each front component's MCP App document
const buildFrontComponentMcpAppRuntime = async () => ({
  source: await buildFrontComponentDocumentScript({
    entryPoint: 'src/mcp-app/bootFrontComponentMcpApp.ts',
    format: 'esm',
  }),
  stylesheet: await buildFrontComponentDocumentStylesheet(
    'src/remote/document/styles/frontComponentDocument.css',
  ),
});

buildFrontComponentMcpAppRuntime()
  .then(async (runtime) => {
    await mkdir(dirname(OUTPUT_FILE), { recursive: true });
    await writeFile(OUTPUT_FILE, JSON.stringify(runtime));
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
