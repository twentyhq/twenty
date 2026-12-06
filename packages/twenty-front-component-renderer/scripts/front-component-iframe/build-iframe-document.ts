import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { buildFrontComponentDocumentScript } from '../front-component-document/buildFrontComponentDocumentScript';
import { buildFrontComponentDocumentStylesheet } from '../front-component-document/buildFrontComponentDocumentStylesheet';

const OUTPUT_FILE = resolve(
  __dirname,
  '../../src/remote/iframe/generated/frontComponentIframeDocument.ts',
);

const escapeClosingTag = ({
  code,
  tagName,
}: {
  code: string;
  tagName: string;
}): string => code.replace(new RegExp(`</${tagName}`, 'gi'), `<\\/${tagName}`);

const buildIframeDocument = async (): Promise<string> => {
  const [script, stylesheet] = await Promise.all([
    buildFrontComponentDocumentScript({
      entryPoint: 'src/remote/iframe/front-component-iframe-runtime.ts',
      format: 'iife',
    }),
    buildFrontComponentDocumentStylesheet(
      'src/remote/iframe/styles/frontComponentIframe.css',
    ),
  ]);

  return `<!doctype html><html><head><meta charset="utf-8" /><style>${escapeClosingTag({ code: stylesheet, tagName: 'style' })}</style></head><body><script>${escapeClosingTag({ code: script, tagName: 'script' })}</script></body></html>`;
};

buildIframeDocument()
  .then(async (iframeDocument) => {
    await mkdir(dirname(OUTPUT_FILE), { recursive: true });
    await writeFile(
      OUTPUT_FILE,
      `export const FRONT_COMPONENT_IFRAME_DOCUMENT = ${JSON.stringify(iframeDocument)};\n`,
    );
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
