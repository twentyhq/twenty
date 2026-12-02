import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { ThemeProvider } from 'twenty-ui/theme';

import { AiChatInstanceContext } from '@/ai-chat/contexts/AiChatInstanceContext';
import { ThinkingStepsDisplay } from '@/ai-chat/thinking-steps/components/ThinkingStepsDisplay';
import { type RenderAiChatAuthorHeader } from '@/ai-chat/thinking-steps/types/RenderAiChatAuthorHeader';
import { type ThinkingStepPart } from '@/ai-chat/thinking-steps/types/ThinkingStepPart';

jest.mock('@/ai/hooks/useGetToolIndex', () => ({
  useGetToolIndex: () => ({
    toolIndex: [],
    loading: false,
    error: undefined,
  }),
}));

jest.mock('@/ai-chat/message-content/components/LazyMarkdownRenderer', () => ({
  LazyMarkdownRenderer: ({ text }: { text: string }) => (
    <div data-testid="markdown-renderer">{text}</div>
  ),
}));

jest.mock('@/ai-chat/message-content/components/ChatReferenceChip', () => ({
  ChatReferenceChip: ({
    reference,
  }: {
    reference: { displayName: string };
  }) => <span>{reference.displayName}</span>,
}));

const createReasoningPart = ({
  state = 'done',
  text = 'Reasoning content',
}: {
  state?: string;
  text?: string;
} = {}): ThinkingStepPart =>
  ({
    type: 'reasoning',
    text,
    state,
  }) as ThinkingStepPart;

const createToolPart = ({
  input = { query: 'crm software' },
  output = { result: { ok: true } },
  state = 'output-available',
  type = 'tool-web_search',
  errorText,
}: {
  type?: `tool-${string}`;
  input?: Record<string, unknown>;
  output?: unknown;
  state?: string;
  errorText?: string;
} = {}): ThinkingStepPart =>
  ({
    type,
    toolCallId: `${type}-call-id`,
    input,
    output,
    state,
    errorText,
  }) as ThinkingStepPart;

const AI_CHAT_INSTANCE = {
  instanceId: 'thinking-steps-test-instance',
  threadId: 'thinking-steps-test-thread',
  onThreadChange: () => {},
};

type ThinkingStepsDisplayTestProps = {
  parts: ThinkingStepPart[];
  hasToolStep?: boolean;
  isLastMessageStreaming: boolean;
  isTrailingWhileStreaming?: boolean;
  workDurationMs?: number | null;
  renderAuthorHeader?: RenderAiChatAuthorHeader;
};

const buildThinkingStepsDisplay = ({
  store,
  isLastMessageStreaming,
  parts,
  hasToolStep,
  isTrailingWhileStreaming = false,
  workDurationMs,
  renderAuthorHeader,
}: ThinkingStepsDisplayTestProps & {
  store: ReturnType<typeof createStore>;
}) => (
  <JotaiProvider store={store}>
    <ThemeProvider colorScheme="light">
      <AiChatInstanceContext.Provider value={AI_CHAT_INSTANCE}>
        <ThinkingStepsDisplay
          messageId="thinking-steps-test-message"
          parts={parts}
          hasToolStep={hasToolStep}
          isLastMessageStreaming={isLastMessageStreaming}
          isTrailingWhileStreaming={isTrailingWhileStreaming}
          workDurationMs={workDurationMs}
          renderAuthorHeader={renderAuthorHeader}
        />
      </AiChatInstanceContext.Provider>
    </ThemeProvider>
  </JotaiProvider>
);

const renderThinkingStepsDisplay = ({
  store = createStore(),
  ...props
}: ThinkingStepsDisplayTestProps & {
  store?: ReturnType<typeof createStore>;
}) => {
  const renderResult = render(buildThinkingStepsDisplay({ store, ...props }));

  return {
    ...renderResult,
    rerenderThinkingStepsDisplay: (nextProps: ThinkingStepsDisplayTestProps) =>
      renderResult.rerender(buildThinkingStepsDisplay({ store, ...nextProps })),
  };
};

describe('ThinkingStepsDisplay', () => {
  it('should show the running step as a single line while streaming', () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: true,
      parts: [
        createToolPart(),
        createReasoningPart({
          state: 'streaming',
          text: 'Active reasoning content',
        }),
      ],
    });

    expect(screen.getByRole('button', { name: 'Thinking' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.queryByText('Searched the web for crm software')).toBeNull();
    expect(screen.queryByText('Active reasoning content')).toBeNull();
  });

  it('should label the line with a tool step awaiting its output', () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: true,
      parts: [createToolPart({ output: null, state: 'input-available' })],
    });

    expect(
      screen.getByText('Searching the web for crm software'),
    ).toBeInTheDocument();
  });

  it('should show thinking between steps', () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: true,
      isTrailingWhileStreaming: true,
      parts: [createToolPart()],
    });

    expect(screen.getByText('Thinking')).toBeInTheDocument();
  });

  it('should keep thinking while a wrapped tool call is still being written', () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: true,
      parts: [
        createToolPart({
          type: 'tool-execute_tool',
          input: {},
          output: null,
          state: 'input-streaming',
        }),
      ],
    });

    expect(screen.getByText('Thinking')).toBeInTheDocument();
    expect(screen.queryByText(/execute_tool/)).toBeNull();
  });

  it('should label the line with the running tool rather than thinking', () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: true,
      isTrailingWhileStreaming: true,
      parts: [createToolPart({ output: null, state: 'input-available' })],
    });

    expect(screen.queryByText('Thinking')).toBeNull();
    expect(
      screen.getByText('Searching the web for crm software'),
    ).toBeInTheDocument();
  });

  it('should show the work time while the answer streams', () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: true,
      workDurationMs: 4_000,
      parts: [createToolPart()],
    });

    expect(
      screen.getByRole('button', { name: 'Worked for 4s' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Thinking')).toBeNull();
  });

  it('should keep the same single line when the stream ends', () => {
    const parts = [
      createToolPart(),
      createReasoningPart({
        state: 'done',
        text: 'Completed reasoning content',
      }),
    ];
    const { rerenderThinkingStepsDisplay } = renderThinkingStepsDisplay({
      isLastMessageStreaming: true,
      parts,
    });

    const line = screen.getByRole('button', { name: '2 steps' });

    rerenderThinkingStepsDisplay({
      parts,
      isLastMessageStreaming: false,
      workDurationMs: 83_000,
    });

    expect(screen.getByRole('button', { name: 'Worked for 1m 23s' })).toBe(
      line,
    );
    expect(screen.queryByText('Thought')).toBeNull();
  });

  it('should label the line with the latest reasoning title', () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: true,
      parts: [
        createReasoningPart({
          state: 'streaming',
          text: '**Looking into the data**\n\nFirst pass.\n\n**Selecting tool fields**\n\nThe query',
        }),
      ],
    });

    expect(screen.getByText('Selecting tool fields')).toBeInTheDocument();
    expect(screen.queryByText('Thinking')).toBeNull();
  });

  it('should render done state collapsed by default', () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: false,
      parts: [
        createToolPart(),
        createReasoningPart({
          state: 'done',
          text: 'Completed reasoning content',
        }),
      ],
    });

    const summaryButton = screen.getByRole('button', { name: /2 steps/i });

    expect(summaryButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Thought')).toBeNull();
    expect(screen.queryByText('Completed reasoning content')).toBeNull();
  });

  it('should summarize done state with the work duration when known', () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: false,
      workDurationMs: 83_000,
      parts: [createToolPart(), createReasoningPart()],
    });

    expect(
      screen.getByRole('button', { name: 'Worked for 1m 23s' }),
    ).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText(/steps/i)).toBeNull();
  });

  it('should say worked when a tool ran outside the listed steps', () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: false,
      workDurationMs: 4_000,
      parts: [createReasoningPart()],
      hasToolStep: true,
    });

    expect(
      screen.getByRole('button', { name: 'Worked for 4s' }),
    ).toBeInTheDocument();
  });

  it('should say thought rather than worked when no tool ran', () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: false,
      workDurationMs: 4_000,
      parts: [createReasoningPart()],
    });

    expect(
      screen.getByRole('button', { name: 'Thought for 4s' }),
    ).toBeInTheDocument();
  });

  it('collapses the steps and restores the timestamp when the duration is clicked', async () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: false,
      workDurationMs: 4_000,
      parts: [createToolPart()],
      renderAuthorHeader: ({ renderTimestamp }) => (
        <>Marcel {renderTimestamp?.('2:51 PM') ?? '2:51 PM'}</>
      ),
    });

    const header = screen.getByRole('button', { name: 'Marcel 2:51 PM' });

    expect(screen.queryByText('Worked for 4s')).toBeNull();
    await userEvent.click(header);
    await waitFor(() => expect(header).toHaveTextContent('Worked for 4s'));
    await waitFor(() => expect(header).not.toHaveTextContent('2:51 PM'));
    await userEvent.click(screen.getByText('Worked for 4s'));

    expect(header).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() => expect(header).toHaveTextContent('2:51 PM'));
    await waitFor(() => expect(screen.queryByText('Worked for 4s')).toBeNull());
  });

  it('should render rows, then reasoning content once its row is expanded', async () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: false,
      parts: [
        createToolPart(),
        createReasoningPart({
          state: 'done',
          text: 'Completed reasoning content',
        }),
      ],
    });

    const summaryButton = screen.getByRole('button', { name: /2 steps/i });

    await userEvent.click(summaryButton);

    expect(summaryButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByText('Completed reasoning content')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Thought' }));

    expect(screen.getByText('Completed reasoning content')).toBeInTheDocument();
    expect(
      screen.getByText('Searched the web for crm software'),
    ).toBeInTheDocument();
  });

  it('should offer the details of a tool step from its row', async () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: false,
      parts: [createToolPart()],
    });

    await userEvent.click(screen.getByRole('button', { name: /1 step/i }));

    expect(
      screen.getByRole('button', { name: 'Show details' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Output' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Input' })).toBeNull();
  });

  it('should stay expanded when the message mounts again', async () => {
    const store = createStore();
    const props = {
      isLastMessageStreaming: false,
      parts: [createToolPart()],
    };
    const { unmount } = renderThinkingStepsDisplay({ ...props, store });

    await userEvent.click(screen.getByRole('button', { name: /1 step/i }));
    unmount();
    renderThinkingStepsDisplay({ ...props, store });

    expect(screen.getByRole('button', { name: /1 step/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(
      screen.getByRole('button', { name: 'Show details' }),
    ).toBeInTheDocument();
  });

  it('should offer the details of a tool step loaded from history', async () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: false,
      parts: [createToolPart({ errorText: '' })],
    });

    await userEvent.click(screen.getByRole('button', { name: /1 step/i }));

    expect(
      screen.getByRole('button', { name: 'Show details' }),
    ).toBeInTheDocument();
  });

  it('should display the error of a failed tool step in its row', async () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: false,
      parts: [
        createToolPart({
          output: undefined,
          state: 'output-error',
          errorText: 'Search provider unavailable',
        }),
      ],
    });

    await userEvent.click(screen.getByRole('button', { name: /1 step/i }));

    expect(screen.getByText('Search provider unavailable')).toBeInTheDocument();
  });

  it('should leave record ids out of the error of a failed tool step', async () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: false,
      parts: [
        createToolPart({
          output: undefined,
          state: 'output-error',
          errorText:
            'task 3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b: Conversations cannot be attached to task records',
        }),
      ],
    });

    await userEvent.click(screen.getByRole('button', { name: /1 step/i }));

    expect(
      screen.getByText('Conversations cannot be attached to task records'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b/),
    ).toBeNull();
  });

  it('should show the record of a tool step in its row', async () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: false,
      parts: [
        createToolPart({
          type: 'tool-find_many_companies',
          input: {},
          output: {
            message: 'Found 1 company record',
            recordReferences: [
              {
                objectNameSingular: 'company',
                recordId: '20202020-0000-4000-8000-000000000001',
                displayName: 'Clearstreet',
              },
            ],
          },
        }),
      ],
    });

    expect(screen.queryByText('Clearstreet')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: /1 step/i }));

    expect(screen.getByText('Clearstreet')).toBeInTheDocument();
  });

  it('should count the records of a tool step that returned several', async () => {
    renderThinkingStepsDisplay({
      isLastMessageStreaming: false,
      parts: [
        createToolPart({
          type: 'tool-find_many_companies',
          input: {},
          output: {
            message: 'Found 2 company records',
            recordReferences: [
              {
                objectNameSingular: 'company',
                recordId: '20202020-0000-4000-8000-000000000001',
                displayName: 'Clearstreet',
              },
              {
                objectNameSingular: 'company',
                recordId: '20202020-0000-4000-8000-000000000002',
                displayName: 'Northwind',
              },
            ],
          },
        }),
      ],
    });

    await userEvent.click(screen.getByRole('button', { name: /1 step/i }));

    expect(screen.getByText('2 records')).toBeInTheDocument();
    expect(screen.queryByText('Clearstreet')).toBeNull();
  });
});
