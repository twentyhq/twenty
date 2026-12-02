import { type CodePointRange } from 'src/logic-functions/types/code-point-range.type';

export const canRenderTextWithCodePointRanges = ({
  text,
  codePointRanges,
}: {
  text: string;
  codePointRanges: CodePointRange[];
}): boolean =>
  Array.from(text).every((character) => {
    const codePoint = character.codePointAt(0) ?? 0;

    return codePointRanges.some(
      ({ start, end }) => codePoint >= start && codePoint <= end,
    );
  });
