import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CAMERA_TILE_FONT_FILE_PATH } from 'src/__tests__/camera-tile-font-file-path';
import { getCameraTileFontOrThrow } from 'src/logic-functions/data/get-camera-tile-font-or-throw.util';

vi.mock('src/logic-functions/data/fetch-public-asset-or-throw.util', () => ({
  fetchPublicAssetOrThrow: async () => readFileSync(CAMERA_TILE_FONT_FILE_PATH),
}));

describe('getCameraTileFontOrThrow', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('writes the font to disk and points fontconfig at an empty configuration', async () => {
    vi.stubEnv('FONTCONFIG_FILE', undefined);

    const font = await getCameraTileFontOrThrow();

    expect(readFileSync(font.filePath)).toEqual(
      readFileSync(CAMERA_TILE_FONT_FILE_PATH),
    );
    expect(font.codePointRanges.length).toBeGreaterThan(0);
    expect(readFileSync(process.env.FONTCONFIG_FILE ?? '', 'utf8')).toContain(
      '<fontconfig></fontconfig>',
    );
  });
});
