import { build } from 'esbuild';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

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
export const buildFrontComponentMcpAppRuntime = async (): Promise<{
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

if (require.main === module) {
  void buildFrontComponentMcpAppRuntime().then((runtime) =>
    writeFile(
      resolve(
        RENDERER_DIRECTORY,
        '../twenty-server/src/engine/metadata-modules/front-component/mcp-app/constants/generated/front-component-mcp-app-runtime.json',
      ),
      `${JSON.stringify(runtime, null, 2)}\n`,
    ),
  );
}
