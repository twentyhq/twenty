import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { getAiChatReplyWorkDurationMs } from '@/ai-chat/messages/utils/getAiChatReplyWorkDurationMs';

const buildMessage = ({
  startedAt,
  finishedAt,
}: {
  startedAt?: string;
  finishedAt?: string;
} = {}): Pick<ExtendedUIMessage, 'metadata'> => ({
  metadata: {
    createdAt: '2026-01-01T10:00:00.000Z',
    startedAt: isDefined(startedAt)
      ? `2026-01-01T10:00:${startedAt}Z`
      : undefined,
    finishedAt: isDefined(finishedAt)
      ? `2026-01-01T10:00:${finishedAt}Z`
      : undefined,
  },
});

describe('getAiChatReplyWorkDurationMs', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-01-01T10:00:30.000Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each<{
    description: string;
    messages: Pick<ExtendedUIMessage, 'metadata'>[];
    isStreaming: boolean;
    expected: number | null;
  }>([
    {
      description: 'measures a streaming reply up to now',
      messages: [buildMessage({ startedAt: '00.000' })],
      isStreaming: true,
      expected: 30_000,
    },
    {
      description: 'adds the durations of the message and its continuation',
      messages: [
        buildMessage({ startedAt: '00.000', finishedAt: '03.000' }),
        buildMessage({ startedAt: '10.000', finishedAt: '14.000' }),
      ],
      isStreaming: false,
      expected: 7_000,
    },
    {
      description: 'drops a piece under one second before adding the others',
      messages: [
        buildMessage({ startedAt: '00.000', finishedAt: '00.500' }),
        buildMessage({ startedAt: '10.000', finishedAt: '14.000' }),
      ],
      isStreaming: false,
      expected: 4_000,
    },
    {
      description: 'returns null when no piece has a duration',
      messages: [
        buildMessage(),
        buildMessage({ startedAt: '10.000', finishedAt: '10.040' }),
      ],
      isStreaming: false,
      expected: null,
    },
    {
      description:
        'counts only the finished pieces when the last one stopped without an end time',
      messages: [
        buildMessage({ startedAt: '00.000', finishedAt: '03.000' }),
        buildMessage({ startedAt: '10.000' }),
      ],
      isStreaming: false,
      expected: 3_000,
    },
    {
      description: 'measures only the last piece up to now while it streams',
      messages: [
        buildMessage({ startedAt: '00.000' }),
        buildMessage({ startedAt: '10.000' }),
        buildMessage({ startedAt: '20.000' }),
      ],
      isStreaming: true,
      expected: 10_000,
    },
  ])('$description', ({ messages, isStreaming, expected }) => {
    expect(getAiChatReplyWorkDurationMs({ messages, isStreaming })).toBe(
      expected,
    );
  });
});
