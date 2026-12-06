import { build } from 'esbuild';
import { resolve } from 'node:path';

const RENDERER_DIRECTORY = resolve(__dirname, '../..');

export const buildFrontComponentDocumentStylesheet = async (
  entryPoint: string,
): Promise<string> => {
  const result = await build({
    entryPoints: [resolve(RENDERER_DIRECTORY, entryPoint)],
    bundle: true,
    minify: true,
    legalComments: 'none',
    loader: { '.woff2': 'dataurl' },
    write: false,
  });

  return result.outputFiles[0].text;
};
