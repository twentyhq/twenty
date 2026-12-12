import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { CAMERA_TILE_FONT_FILE_PATH } from 'src/__tests__/camera-tile-font-file-path';
import { parseFontCodePointRangesOrThrow } from 'src/logic-functions/utils/parse-font-code-point-ranges-or-throw.util';

const codePointRanges = parseFontCodePointRangesOrThrow(
  readFileSync(CAMERA_TILE_FONT_FILE_PATH),
);

const isCovered = (character: string) =>
  codePointRanges.some(
    ({ start, end }) =>
      (character.codePointAt(0) ?? 0) >= start &&
      (character.codePointAt(0) ?? 0) <= end,
  );

describe('parseFontCodePointRangesOrThrow', () => {
  it.each(['A', 'é', 'ß', 'Я', 'Ω', '™', '…'])(
    'lists %s as covered by the camera tile font',
    (character) => {
      expect(isCovered(character)).toBe(true);
    },
  );

  it.each(['日', 'ش', 'Ａ', '🚀'])(
    'leaves %s out of the camera tile font',
    (character) => {
      expect(isCovered(character)).toBe(false);
    },
  );

  it('throws on a file that is not a font', () => {
    expect(() =>
      parseFontCodePointRangesOrThrow(Buffer.from('not a font file at all')),
    ).toThrow('font has no character map table');
  });
});
