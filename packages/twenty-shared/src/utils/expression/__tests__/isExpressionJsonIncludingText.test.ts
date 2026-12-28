import { isExpressionJsonIncludingText } from '@/utils/expression/isExpressionJsonIncludingText';

describe('isExpressionJsonIncludingText', () => {
  it('should find a text among the keys and the values, whatever the letter case', () => {
    const value = { plan: 'Pro', seats: 5, tags: ['Early'] };

    expect(isExpressionJsonIncludingText({ value, text: 'pro' })).toBe(true);
    expect(isExpressionJsonIncludingText({ value, text: 'PLAN' })).toBe(true);
    expect(isExpressionJsonIncludingText({ value, text: 'early' })).toBe(true);
    expect(isExpressionJsonIncludingText({ value, text: '"seats":5' })).toBe(
      true,
    );
    expect(isExpressionJsonIncludingText({ value, text: 'enterprise' })).toBe(
      false,
    );
  });

  it('should read a text that holds JSON as the JSON it holds', () => {
    expect(
      isExpressionJsonIncludingText({
        value: '{"plan":"Pro"}',
        text: '"plan":"pro"',
      }),
    ).toBe(true);
    expect(
      isExpressionJsonIncludingText({ value: 'not json', text: 'JSON' }),
    ).toBe(true);
  });

  it('should find nothing in a value that is not set or empty', () => {
    expect(isExpressionJsonIncludingText({ value: null, text: '' })).toBe(
      false,
    );
    expect(
      isExpressionJsonIncludingText({ value: undefined, text: 'null' }),
    ).toBe(false);
    expect(isExpressionJsonIncludingText({ value: '', text: '' })).toBe(false);
    expect(
      isExpressionJsonIncludingText({ value: ' null ', text: 'null' }),
    ).toBe(false);
  });

  it('should find the empty text in any value that holds something', () => {
    expect(isExpressionJsonIncludingText({ value: {}, text: '' })).toBe(true);
    expect(isExpressionJsonIncludingText({ value: [], text: null })).toBe(true);
    expect(isExpressionJsonIncludingText({ value: 0, text: undefined })).toBe(
      true,
    );
  });

  it('should look for a searched value that is not a text as its text', () => {
    expect(
      isExpressionJsonIncludingText({ value: { seats: 5 }, text: 5 }),
    ).toBe(true);
    expect(
      isExpressionJsonIncludingText({ value: { isPaid: true }, text: true }),
    ).toBe(true);
  });
});
