import { toToolJsonSchema } from 'src/engine/core-modules/record-crud/utils/to-tool-json-schema.util';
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

  it.each([
    { contextChars: -1 },
    { contextChars: 1.5 },
    { contextChars: '200' },
    { maxMatches: 0 },
    { maxMatches: 2.5 },
  ])('rejects the invalid input %p', (invalidInput) => {
    const parseResult = SearchOutputInputZodSchema.safeParse({
      ...requiredInput,
      ...invalidInput,
    });

    expect(parseResult.success).toBe(false);
    expect(parseResult.error?.issues[0].path).toEqual(
      Object.keys(invalidInput),
    );
  });

  it('states the maximums in the JSON schema shown to the model', () => {
    expect(toToolJsonSchema(SearchOutputInputZodSchema)).toMatchObject({
      properties: {
        contextChars: {
          description: expect.stringContaining(
            `max ${MAX_SEARCH_OUTPUT_CONTEXT_CHARS}`,
          ),
        },
        maxMatches: {
          description: expect.stringContaining(
            `max ${MAX_SEARCH_OUTPUT_MATCHES}`,
          ),
        },
      },
    });
  });
});
