import { isExpressionJsonIncludingText } from '@/utils/expression/isExpressionJsonIncludingText';

describe('isExpressionJsonIncludingText', () => {
  it('should find a text among the keys and the values, whatever the letter case', () => {
    const value = { plan: 'Pro', seats: 5, tags: ['Early'] };

    expect(isExpressionJsonIncludingText(value, 'pro')).toBe(true);
    expect(isExpressionJsonIncludingText(value, 'PLAN')).toBe(true);
    expect(isExpressionJsonIncludingText(value, 'early')).toBe(true);
    expect(isExpressionJsonIncludingText(value, '"seats":5')).toBe(true);
    expect(isExpressionJsonIncludingText(value, 'enterprise')).toBe(false);
  });

  it('should read a text that holds JSON as the JSON it holds', () => {
    expect(
      isExpressionJsonIncludingText('{"plan":"Pro"}', '"plan":"pro"'),
    ).toBe(true);
    expect(isExpressionJsonIncludingText('not json', 'JSON')).toBe(true);
  });

  it('should find nothing in a value that is not set or empty', () => {
    expect(isExpressionJsonIncludingText(null, '')).toBe(false);
    expect(isExpressionJsonIncludingText(undefined, 'null')).toBe(false);
    expect(isExpressionJsonIncludingText('', '')).toBe(false);
    expect(isExpressionJsonIncludingText(' null ', 'null')).toBe(false);
  });

  it('should find the empty text in any value that holds something', () => {
    expect(isExpressionJsonIncludingText({}, '')).toBe(true);
    expect(isExpressionJsonIncludingText([], null)).toBe(true);
    expect(isExpressionJsonIncludingText(0, undefined)).toBe(true);
  });

  it('should look for a searched value that is not a text as its text', () => {
    expect(isExpressionJsonIncludingText({ seats: 5 }, 5)).toBe(true);
    expect(isExpressionJsonIncludingText({ isPaid: true }, true)).toBe(true);
  });
});
