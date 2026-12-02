import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { CAMERA_TILE_FONT_FILE_PATH } from 'src/__tests__/camera-tile-font-file-path';
import { canRenderTextWithCodePointRanges } from 'src/logic-functions/utils/can-render-text-with-code-point-ranges.util';
import { parseFontCodePointRangesOrThrow } from 'src/logic-functions/utils/parse-font-code-point-ranges-or-throw.util';

const codePointRanges = parseFontCodePointRangesOrThrow(
  readFileSync(CAMERA_TILE_FONT_FILE_PATH),
);

const canRender = (text: string) =>
  canRenderTextWithCodePointRanges({ text, codePointRanges });

describe('canRenderTextWithCodePointRanges', () => {
  it.each([
    'Acme Inc.',
    'Société Générale',
    'Straße & Co',
    'Αθήνα',
    'Яндекс',
    'R&D 2026',
    'Acme™',
    'Acme®',
    'Acme™\u{FE0F}',
    'Cafe\u{301}',
  ])('accepts %s', (text) => {
    expect(canRender(text)).toBe(true);
  });

  it.each([
    '日本商事',
    'شركة',
    'Acme 🚀',
    'Acme 🇫🇷',
    'Team 1️⃣',
    'שלום',
    'ＡＣＭＥ',
    '「Acme」',
  ])('rejects %s', (text) => {
    expect(canRender(text)).toBe(false);
  });
});
