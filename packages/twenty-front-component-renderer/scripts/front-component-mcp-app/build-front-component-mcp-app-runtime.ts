import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { buildFrontComponentDocumentScript } from '../front-component-document/buildFrontComponentDocumentScript';
import { buildFrontComponentDocumentStylesheet } from '../front-component-document/buildFrontComponentDocumentStylesheet';

const OUTPUT_FILE = resolve(
  __dirname,
  '../../../twenty-server/src/engine/metadata-modules/front-component/mcp-app/generated/front-component-mcp-app-runtime.json',
);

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
