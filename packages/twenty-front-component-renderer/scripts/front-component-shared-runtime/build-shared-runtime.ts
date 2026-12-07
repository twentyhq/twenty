import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { buildFrontComponentDocumentAssets } from '../front-component-document/buildFrontComponentDocumentAssets';

const OUTPUT_DIRECTORY = resolve(
  __dirname,
  '../../../twenty-front/public/front-component-shell',
);

const build = async () => {
  const [{ script: runtimeScript }, { script: surfaceScript, stylesheet }] =
    await Promise.all([
      buildFrontComponentDocumentAssets({
        scriptEntryPoint:
          'src/remote/shared-runtime/front-component-shared-runtime.ts',
        stylesheetEntryPoint:
          'src/remote/iframe/styles/frontComponentIframe.css',
      }),
      buildFrontComponentDocumentAssets({
        scriptEntryPoint: 'src/remote/iframe/front-component-iframe-runtime.ts',
        stylesheetEntryPoint:
          'src/remote/iframe/styles/frontComponentIframe.css',
      }),
    ]);

  await mkdir(OUTPUT_DIRECTORY, { recursive: true });
  await writeFile(resolve(OUTPUT_DIRECTORY, 'runtime.js'), runtimeScript);
  await writeFile(resolve(OUTPUT_DIRECTORY, 'surface.js'), surfaceScript);
  await writeFile(resolve(OUTPUT_DIRECTORY, 'shell.css'), stylesheet);
  await writeFile(
    resolve(OUTPUT_DIRECTORY, 'runtime.html'),
    '<!doctype html><html><head><meta charset="utf-8" /></head><body><script src="runtime.js"></script></body></html>',
  );
  await writeFile(
    resolve(OUTPUT_DIRECTORY, 'surface.html'),
    '<!doctype html><html><head><meta charset="utf-8" /><link rel="stylesheet" href="shell.css" /></head><body><script src="surface.js"></script></body></html>',
  );
};

build().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
