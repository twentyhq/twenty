import { type CodePointRange } from 'src/logic-functions/types/code-point-range.type';

// Variation selectors, joiners and soft hyphens draw nothing, so a font does
// not have to carry them
const INVISIBLE_CODE_POINT_PATTERN = /\p{Default_Ignorable_Code_Point}/u;

export const canRenderTextWithCodePointRanges = ({
  text,
  codePointRanges,
}: {
  text: string;
  codePointRanges: CodePointRange[];
}): boolean =>
  Array.from(text.normalize('NFC')).every((character) => {
    const codePoint = character.codePointAt(0) ?? 0;

    return (
      INVISIBLE_CODE_POINT_PATTERN.test(character) ||
      codePointRanges.some(
        ({ start, end }) => codePoint >= start && codePoint <= end,
      )
    );
  });
