import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const RENDERER_DIRECTORY = resolve(__dirname, '../..');

const TWENTY_SHARED_ENTRY_POINTS = ['application', 'types', 'utils'];

const buildStylesheet = async (): Promise<string> => {
  const result = await build({
    entryPoints: [
      resolve(
        RENDERER_DIRECTORY,
        'src/mcp-app/styles/frontComponentMcpApp.css',
      ),
    ],
    bundle: true,
    minify: true,
    legalComments: 'none',
    write: false,
  });

  return result.outputFiles[0].text;
};

// The server links this module into each front component's MCP App document
const buildFrontComponentMcpAppRuntime = async (): Promise<{
  source: string;
  stylesheet: string;
}> => {
  const result = await build({
    entryPoints: [
      resolve(RENDERER_DIRECTORY, 'src/mcp-app/bootFrontComponentMcpApp.ts'),
    ],
    bundle: true,
    platform: 'browser',
    format: 'esm',
    minify: true,
    legalComments: 'none',
    write: false,
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    alias: {
      'twenty-sdk/front-component-renderer': resolve(
        RENDERER_DIRECTORY,
        '../twenty-sdk/src/front-component-renderer/index.ts',
      ),
      ...Object.fromEntries(
        TWENTY_SHARED_ENTRY_POINTS.map((entryPoint) => [
          `twenty-shared/${entryPoint}`,
          resolve(
            RENDERER_DIRECTORY,
            `../twenty-shared/src/${entryPoint}/index.ts`,
          ),
        ]),
      ),
    },
  });

  return {
    source: result.outputFiles[0].text,
    stylesheet: await buildStylesheet(),
  };
};

const OUTPUT_FILE = resolve(
  RENDERER_DIRECTORY,
  '../twenty-server/src/engine/metadata-modules/front-component/mcp-app/generated/front-component-mcp-app-runtime.json',
);

buildFrontComponentMcpAppRuntime()
  .then(async (runtime) => {
    await mkdir(dirname(OUTPUT_FILE), { recursive: true });
    await writeFile(OUTPUT_FILE, JSON.stringify(runtime));
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
