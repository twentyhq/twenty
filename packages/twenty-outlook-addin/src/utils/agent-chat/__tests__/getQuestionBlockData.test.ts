import { describe, expect, it } from 'vitest';

import { getQuestionBlockData } from '../getQuestionBlockData';

const question = {
  header: 'Note',
  question: 'Which record should the note go on?',
  options: [{ label: 'The person' }, { label: 'The company' }],
};

describe('getQuestionBlockData', () => {
  it('treats a question without a result yet as open', () => {
    expect(
      getQuestionBlockData({ input: question, output: undefined }),
    ).toEqual({ question, status: 'pending', answer: null });
  });

  it('reads an answered question', () => {
    expect(
      getQuestionBlockData({
        input: question,
        output: {
          result: {
            status: 'answered',
            answer: { selectedOptionIndices: [1] },
          },
        },
      }),
    ).toEqual({
      question,
      status: 'answered',
      answer: { selectedOptionIndices: [1] },
    });
  });

  it('does not offer to answer a question whose status it does not know', () => {
    expect(
      getQuestionBlockData({
        input: question,
        output: { result: { status: 'expired' } },
      }),
    ).toBeNull();
  });
});
