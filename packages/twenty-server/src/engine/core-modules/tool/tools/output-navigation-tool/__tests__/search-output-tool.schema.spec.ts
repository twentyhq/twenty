import { MAX_SEARCH_OUTPUT_CONTEXT_CHARS } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-search-output-context-chars.constant';
import { MAX_SEARCH_OUTPUT_MATCHES } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-search-output-matches.constant';
import { SearchOutputInputZodSchema } from 'src/engine/core-modules/tool/tools/output-navigation-tool/search-output-tool.schema';

const requiredInput = { fileId: 'file-id', pattern: 'needle' };

describe('SearchOutputInputZodSchema', () => {
  it.each([
    { contextChars: MAX_SEARCH_OUTPUT_CONTEXT_CHARS + 3000 },
    { maxMatches: MAX_SEARCH_OUTPUT_MATCHES + 400 },
  ])('accepts the oversized input %p', (oversizedInput) => {
    const parseResult = SearchOutputInputZodSchema.safeParse({
      ...requiredInput,
      ...oversizedInput,
    });

    expect(parseResult.success).toBe(true);
  });
});
