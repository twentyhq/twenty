import { writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isDefined } from 'twenty-sdk/utils';

import { CAMERA_TILE_FONT_ASSET_PATH } from 'src/logic-functions/constants/camera-tile-asset-paths';
import { fetchPublicAssetOrThrow } from 'src/logic-functions/data/fetch-public-asset-or-throw.util';
import { type CameraTileFont } from 'src/logic-functions/types/camera-tile-font.type';
import { parseFontCodePointRangesOrThrow } from 'src/logic-functions/utils/parse-font-code-point-ranges-or-throw.util';

const FONT_FILE_PATH = join(
  tmpdir(),
  `call-recorder-inter-semibold-${process.pid}.ttf`,
);
const FONTCONFIG_FILE_PATH = join(
  tmpdir(),
  `call-recorder-fontconfig-${process.pid}.conf`,
);
const EMPTY_FONTCONFIG =
  '<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig></fontconfig>';

const cameraTileFontCache = new Map<string, Promise<CameraTileFont>>();

const loadCameraTileFontOrThrow = async (): Promise<CameraTileFont> => {
  const font = await fetchPublicAssetOrThrow(CAMERA_TILE_FONT_ASSET_PATH);

  await Promise.all([
    writeFile(FONT_FILE_PATH, font),
    writeFile(FONTCONFIG_FILE_PATH, EMPTY_FONTCONFIG),
  ]);

  // Lambda has no system fontconfig file, which makes every text render log
  // an error. An empty one also keeps host fonts out, so the tile only ever
  // draws with the font the code point ranges describe.
  process.env.FONTCONFIG_FILE = FONTCONFIG_FILE_PATH;

  return {
    filePath: FONT_FILE_PATH,
    codePointRanges: parseFontCodePointRangesOrThrow(font),
  };
};

export const getCameraTileFontOrThrow = (): Promise<CameraTileFont> => {
  const cachedCameraTileFont = cameraTileFontCache.get(FONT_FILE_PATH);

  if (isDefined(cachedCameraTileFont)) {
    return cachedCameraTileFont;
  }

  const cameraTileFont = loadCameraTileFontOrThrow().catch((error: unknown) => {
    cameraTileFontCache.delete(FONT_FILE_PATH);
    throw error;
  });

  cameraTileFontCache.set(FONT_FILE_PATH, cameraTileFont);

  return cameraTileFont;
};
