import { findMalformedTemplateVariableRanges } from '../find-malformed-template-variable-ranges';

describe('findMalformedTemplateVariableRanges', () => {
  it('should find nothing when every variable is well formed', () => {
    expect(
      findMalformedTemplateVariableRanges(
        'Hi {{name.firstName | default: "there"}}, {{jobTitle}} at {company}',
      ),
    ).toEqual([]);
  });

  it('should return every malformed variable', () => {
    expect(
      findMalformedTemplateVariableRanges(
        'Hi {{jobTitle | there}} and {{jobTitle | default: {there}}}',
      ),
    ).toEqual([
      { startOffset: 3, endOffset: 23 },
      { startOffset: 28, endOffset: 58 },
    ]);
  });

  it('should include a valid variable wrapped in stray braces', () => {
    expect(
      findMalformedTemplateVariableRanges('Hi {{ {{jobTitle}} }}'),
    ).toEqual([{ startOffset: 3, endOffset: 21 }]);
  });

  it('should run an unclosed variable to the end of the template', () => {
    expect(findMalformedTemplateVariableRanges('Hi {{jobTitle there')).toEqual([
      { startOffset: 3, endOffset: 19 },
    ]);
  });
});
