import { type AskQuestionItem } from 'twenty-shared/ai';

import { getAnsweredQuestionsRowLabel } from '@/ai-chat/tool-calls/utils/getAnsweredQuestionsRowLabel';

const PLAN: AskQuestionItem = {
  header: 'Plan',
  question: 'Which plan?',
  options: [{ label: 'Pro' }, { label: 'Team' }],
};

const SEATS: AskQuestionItem = {
  header: 'Seats',
  question: 'How many seats?',
  options: [{ label: '10' }, { label: '50' }],
};

describe('getAnsweredQuestionsRowLabel', () => {
  it.each<{
    description: string;
    questions: AskQuestionItem[];
    teammateDeciderName?: string;
    expected: { labelPrefix: string; summary: string };
  }>([
    {
      description: 'labels a single question with its text',
      questions: [PLAN],
      expected: { labelPrefix: 'Question answered:', summary: 'Which plan?' },
    },
    {
      description: 'drops the colon when the single question has no text',
      questions: [{ ...PLAN, question: '' }],
      expected: { labelPrefix: 'Question answered', summary: '' },
    },
    {
      description: 'summarizes several questions by their headers',
      questions: [PLAN, SEATS],
      expected: { labelPrefix: 'Questions answered:', summary: 'Plan, Seats' },
    },
    {
      description: 'falls back to the first question when a header is missing',
      questions: [PLAN, { ...SEATS, header: '' }],
      expected: { labelPrefix: 'Questions answered:', summary: 'Which plan?' },
    },
    {
      description: 'stays plural without a colon when there is no summary',
      questions: [
        { ...PLAN, question: '' },
        { ...SEATS, header: '' },
      ],
      expected: { labelPrefix: 'Questions answered', summary: '' },
    },
    {
      description: 'shows the display name of a chat reference',
      questions: [
        {
          ...PLAN,
          question:
            'Assign [[record:workspaceMember:20202020-0687-4c41-b707-ed1bfca972a7:Mia Lee]]?',
        },
      ],
      expected: {
        labelPrefix: 'Question answered:',
        summary: 'Assign Mia Lee?',
      },
    },
    {
      description: 'names the teammate who answered a single question',
      questions: [PLAN],
      teammateDeciderName: 'Julia Martin',
      expected: {
        labelPrefix: 'Question answered by Julia Martin:',
        summary: 'Which plan?',
      },
    },
    {
      description: 'names the teammate who answered several questions',
      questions: [
        { ...PLAN, question: '' },
        { ...SEATS, header: '' },
      ],
      teammateDeciderName: 'Julia Martin',
      expected: {
        labelPrefix: 'Questions answered by Julia Martin',
        summary: '',
      },
    },
  ])('$description', ({ questions, teammateDeciderName, expected }) => {
    expect(
      getAnsweredQuestionsRowLabel({ questions, teammateDeciderName }),
    ).toEqual(expected);
  });
});
