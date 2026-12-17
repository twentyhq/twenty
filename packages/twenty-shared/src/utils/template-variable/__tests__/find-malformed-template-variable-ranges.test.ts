import { findMalformedTemplateVariableRanges } from '../find-malformed-template-variable-ranges';

describe('findMalformedTemplateVariableRanges', () => {
  it('should find nothing when every variable is well formed', () => {
    expect(
      findMalformedTemplateVariableRanges(
        'Hi {{name.firstName | default: "there"}}, {{jobTitle}} at {company}',
      ),
    ).toEqual([]);
  });

  it('should return every malformed variable with its offsets', () => {
    expect(
      findMalformedTemplateVariableRanges(
        'Hi {{name.firstName}}, {{jobTitle | there}} and {{oops!}}',
      ),
    ).toEqual([
      { startOffset: 23, endOffset: 43 },
      { startOffset: 48, endOffset: 57 },
    ]);
  });

  it('should span a valid variable that sits inside stray braces', () => {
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
