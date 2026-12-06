import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { getAiChatReplyWorkDurationMs } from '@/ai-chat/messages/utils/getAiChatReplyWorkDurationMs';

const buildMessage = (
  startedAt?: string,
  finishedAt?: string,
): Pick<ExtendedUIMessage, 'metadata'> => ({
  metadata: {
    createdAt: '2026-01-01T10:00:00.000Z',
    startedAt: startedAt && `2026-01-01T10:00:${startedAt}Z`,
    finishedAt: finishedAt && `2026-01-01T10:00:${finishedAt}Z`,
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
    streamEndedAt?: string;
    expected: number | null;
  }>([
    {
      description: 'measures a streaming reply up to now',
      messages: [buildMessage('00.000')],
      isStreaming: true,
      expected: 30_000,
    },
    {
      description: 'measures a reply up to when its stream ended',
      messages: [buildMessage('00.000')],
      isStreaming: false,
      streamEndedAt: '09.000',
      expected: 9_000,
    },
    {
      description: 'adds the durations of the message and its continuation',
      messages: [
        buildMessage('00.000', '03.000'),
        buildMessage('10.000', '14.000'),
      ],
      isStreaming: false,
      expected: 7_000,
    },
    {
      description: 'drops a piece under one second before adding the others',
      messages: [
        buildMessage('00.000', '00.500'),
        buildMessage('10.000', '14.000'),
      ],
      isStreaming: false,
      expected: 4_000,
    },
    {
      description: 'returns null when no piece has a duration',
      messages: [buildMessage(), buildMessage('10.000', '10.040')],
      isStreaming: false,
      expected: null,
    },
    {
      description:
        'counts only the finished pieces when the last one stopped without an end time',
      messages: [buildMessage('00.000', '03.000'), buildMessage('10.000')],
      isStreaming: false,
      expected: 3_000,
    },
    {
      description: 'measures only the last piece up to now while it streams',
      messages: [
        buildMessage('00.000'),
        buildMessage('10.000'),
        buildMessage('20.000'),
      ],
      isStreaming: true,
      expected: 10_000,
    },
    {
      description: 'measures only the last piece up to when the stream ended',
      messages: [
        buildMessage('00.000'),
        buildMessage('10.000'),
        buildMessage('20.000'),
      ],
      isStreaming: false,
      streamEndedAt: '25.000',
      expected: 5_000,
    },
  ])('$description', ({ messages, isStreaming, streamEndedAt, expected }) => {
    expect(
      getAiChatReplyWorkDurationMs({
        messages,
        isStreaming,
        streamEndedAt: streamEndedAt
          ? new Date(`2026-01-01T10:00:${streamEndedAt}Z`).getTime()
          : null,
      }),
    ).toBe(expected);
  });
});
