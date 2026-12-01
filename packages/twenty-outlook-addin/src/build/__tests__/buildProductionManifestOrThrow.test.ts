import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { DEV_ADDIN_ORIGIN } from '../../constants/DEV_ADDIN_ORIGIN';
import { PRODUCTION_MANIFEST_ID } from '../../constants/PRODUCTION_MANIFEST_ID';
import { buildProductionManifestOrThrow } from '../buildProductionManifestOrThrow';

const manifest = readFileSync(
  resolve(__dirname, '../../../manifest.xml'),
  'utf8',
);

describe('buildProductionManifestOrThrow', () => {
  it('points every URL at the hosted add-in and uses the production id', () => {
    const productionManifest = buildProductionManifestOrThrow({
      manifest,
      addinUrl: 'https://outlook.twenty.com/',
    });

    expect(productionManifest).not.toContain(DEV_ADDIN_ORIGIN);
    expect(productionManifest).toContain(
      '<AppDomain>https://outlook.twenty.com</AppDomain>',
    );
    expect(productionManifest).toContain(
      '<SourceLocation DefaultValue="https://outlook.twenty.com/index.html"/>',
    );
    expect(productionManifest).toContain(`<Id>${PRODUCTION_MANIFEST_ID}</Id>`);
  });

  it.each([
    ['http://outlook.twenty.com'],
    ['https://twenty.com/outlook'],
    ['outlook.twenty.com'],
  ])('refuses %s', (addinUrl) => {
    expect(() =>
      buildProductionManifestOrThrow({ manifest, addinUrl }),
    ).toThrow('ADDIN_URL');
  });
});
