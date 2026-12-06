import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { buildFrontComponentDocumentScript } from '../front-component-document/buildFrontComponentDocumentScript';
import { buildFrontComponentDocumentStylesheet } from '../front-component-document/buildFrontComponentDocumentStylesheet';

const OUTPUT_FILE = resolve(
  __dirname,
  '../../dist/mcp-app/front-component-mcp-app-runtime.js',
);

// One classic script: hosts load it with a plain script tag, which needs no CORS from the front's static server
const buildFrontComponentMcpAppRuntime = async (): Promise<string> => {
  const [script, stylesheet] = await Promise.all([
    buildFrontComponentDocumentScript({
      entryPoint: 'src/mcp-app/front-component-mcp-app-runtime.ts',
      format: 'iife',
    }),
    buildFrontComponentDocumentStylesheet(
      'src/remote/document/styles/frontComponentDocument.css',
    ),
  ]);

  return `document.head.append(Object.assign(document.createElement('style'),{textContent:${JSON.stringify(stylesheet)}}));\n${script}`;
};

buildFrontComponentMcpAppRuntime()
  .then(async (runtime) => {
    await mkdir(dirname(OUTPUT_FILE), { recursive: true });
    await writeFile(OUTPUT_FILE, runtime);
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
