import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';
import {
  PUBLISH_FRONT_COMPONENT_TOOL_NAME,
  type ProposedToolCall,
  type ToolCallApprovalResponse,
} from 'twenty-shared/ai';

import { AiChatToolCallApprovalCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalCard';

type RecordFieldsStubProps = {
  values: Record<string, unknown>;
  onChange: (fieldName: string, value: unknown) => void;
};

const refreshFrontComponents = jest.fn();
jest.mock('@/ai-chat/tool-calls/hooks/useRefreshFrontComponents', () => ({
  useRefreshFrontComponents: () => ({ refreshFrontComponents }),
}));

const answerAiChatToolCall = jest.fn();
jest.mock('@/ai-chat/tool-calls/hooks/useAnswerAiChatToolCall', () => ({
  useAnswerAiChatToolCall: () => ({ answerAiChatToolCall }),
}));

const mockRecordFields = jest.fn(
  (_props: RecordFieldsStubProps): ReactNode => null,
);
jest.mock(
  '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecordCreateFields',
  () => ({
    AiChatToolCallApprovalRecordCreateFields: (props: RecordFieldsStubProps) =>
      mockRecordFields(props),
  }),
);
jest.mock(
  '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecord',
  () => ({
    AiChatToolCallApprovalRecord: () => null,
  }),
);
jest.mock(
  '@/ai-chat/tool-calls/components/AiChatToolCallApprovalEmailCard',
  () => ({
    AiChatToolCallApprovalEmailCard: () => null,
  }),
);

jest.mock(
  '@/ai-chat/tool-calls/components/AiChatFrontComponentPreviewContent',
  () => ({
    AiChatFrontComponentPreviewContent: ({ draftId }: { draftId: string }) => (
      <div role="region" aria-label={`Preview of ${draftId}`} />
    ),
  }),
);

const mockFrontComponentIdByToolName = jest.fn(
  (): Map<string, string> => new Map(),
);
jest.mock('@/ai-chat/tool-calls/hooks/useFrontComponentIdByToolName', () => ({
  useFrontComponentIdByToolName: () => mockFrontComponentIdByToolName(),
}));

type FrontComponentRendererStubProps = {
  toolCall: { input?: Record<string, unknown> };
  onToolCallApprovalAnswer: (response: ToolCallApprovalResponse) => void;
  unavailableFallback: ReactNode;
};

const mockIsFrontComponentUnavailable = jest.fn(() => false);
jest.mock('@/front-components/components/LazyFrontComponentRenderer', () => ({
  LazyFrontComponentRenderer: ({
    toolCall,
    onToolCallApprovalAnswer,
    unavailableFallback,
  }: FrontComponentRendererStubProps) =>
    mockIsFrontComponentUnavailable() ? (
      unavailableFallback
    ) : (
      <>
        <button
          onClick={() =>
            onToolCallApprovalAnswer({
              decision: 'approve',
              arguments: { ...toolCall.input, decision: 'DECLINE' },
            })
          }
        >
          Decline booking
        </button>
        <button
          onClick={() => onToolCallApprovalAnswer({ decision: 'approve' })}
        >
          Confirm booking
        </button>
        <button
          onClick={() => onToolCallApprovalAnswer({ decision: 'reject' })}
        >
          Keep booking
        </button>
        <button
          onClick={() => {
            onToolCallApprovalAnswer({ decision: 'approve' });
            onToolCallApprovalAnswer({ decision: 'reject' });
          }}
        >
          Answer twice
        </button>
      </>
    ),
}));

const mockUsePreview = jest.fn();
jest.mock('@/ai-chat/tool-calls/hooks/useAiChatFrontComponentPreview', () => ({
  useAiChatFrontComponentPreview: (draftId: string) => mockUsePreview(draftId),
}));
const mockIsFeatureEnabled = jest.fn();
jest.mock('@/workspace/hooks/useIsFeatureEnabled', () => ({
  useIsFeatureEnabled: () => mockIsFeatureEnabled(),
}));

const PROPOSAL: ProposedToolCall = {
  toolName: 'http_request',
  toolLabel: 'HTTP request',
  summary: 'Notify the billing system of the renewal',
  arguments: { url: 'https://billing.example.com', method: 'POST' },
  template: 'generic',
};

const renderCard = ({
  proposal = PROPOSAL,
}: {
  proposal?: ProposedToolCall;
} = {}) =>
  render(
    <I18nProvider i18n={i18n}>
      <Provider store={createStore()}>
        <AiChatToolCallApprovalCard
          toolCallId="call-1"
          proposal={proposal}
          isActive
        />
      </Provider>
    </I18nProvider>,
  );

describe('AiChatToolCallApprovalCard', () => {
  beforeEach(() => {
    answerAiChatToolCall.mockReset();
    refreshFrontComponents.mockReset();
    mockUsePreview
      .mockReset()
      .mockReturnValue({ preview: { isCurrent: true }, isRendered: true });
    mockIsFeatureEnabled.mockReset().mockReturnValue(true);
    mockFrontComponentIdByToolName.mockReset().mockReturnValue(new Map());
  });

  describe('when the tool has a front component', () => {
    const APP_TOOL_PROPOSAL: ProposedToolCall = {
      toolName: 'app_tool_decide_cal_booking',
      toolLabel: 'tool-decide-cal-booking',
      summary: 'Approve the meeting with Gregory',
      arguments: { bookingId: 'booking-1', decision: 'APPROVE' },
      template: 'generic',
    };

    beforeEach(() => {
      mockIsFrontComponentUnavailable.mockReset().mockReturnValue(false);
      mockFrontComponentIdByToolName.mockReturnValue(
        new Map([['app_tool_decide_cal_booking', 'front-component-1']]),
      );
      answerAiChatToolCall.mockReturnValue(new Promise(() => {}));
    });

    it('lets the component draw the whole card and approve with its own arguments', async () => {
      const user = userEvent.setup();

      renderCard({ proposal: APP_TOOL_PROPOSAL });

      expect(
        screen.queryByRole('textbox', { name: 'Arguments' }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Approve' }),
      ).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Decline booking' }));

      expect(answerAiChatToolCall).toHaveBeenCalledTimes(1);
      expect(answerAiChatToolCall).toHaveBeenCalledWith(
        expect.objectContaining({
          response: {
            decision: 'approve',
            arguments: { bookingId: 'booking-1', decision: 'DECLINE' },
          },
        }),
      );
    });

    it('lets the server use the proposed arguments when the component passes none', async () => {
      const user = userEvent.setup();

      renderCard({ proposal: APP_TOOL_PROPOSAL });

      await user.click(screen.getByRole('button', { name: 'Confirm booking' }));

      expect(answerAiChatToolCall).toHaveBeenCalledWith(
        expect.objectContaining({ response: { decision: 'approve' } }),
      );
    });

    it('rejects when the component says so', async () => {
      const user = userEvent.setup();

      renderCard({ proposal: APP_TOOL_PROPOSAL });

      await user.click(screen.getByRole('button', { name: 'Keep booking' }));

      expect(answerAiChatToolCall).toHaveBeenCalledWith(
        expect.objectContaining({ response: { decision: 'reject' } }),
      );
    });

    it('sends only the first answer when the component answers twice', async () => {
      const user = userEvent.setup();

      renderCard({ proposal: APP_TOOL_PROPOSAL });

      await user.click(screen.getByRole('button', { name: 'Answer twice' }));

      expect(answerAiChatToolCall).toHaveBeenCalledTimes(1);
      expect(answerAiChatToolCall).toHaveBeenCalledWith(
        expect.objectContaining({ response: { decision: 'approve' } }),
      );
    });

    it('falls back to the standard card when the component cannot load', () => {
      mockIsFrontComponentUnavailable.mockReturnValue(true);

      renderCard({ proposal: APP_TOOL_PROPOSAL });

      expect(
        screen.getByRole('textbox', { name: 'Arguments' }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Approve' }),
      ).toBeInTheDocument();
    });
  });

  it('shows what the call does and which tool it runs', () => {
    renderCard();

    expect(screen.getByText(PROPOSAL.summary)).toBeInTheDocument();
    expect(screen.getByText('HTTP request')).toBeInTheDocument();
  });

  it('keeps Approve and Reject for a tool without a built-in label', () => {
    renderCard({
      proposal: {
        ...PROPOSAL,
        toolName: 'mcp__linear__create_issue',
        toolLabel: 'create_issue',
      },
    });

    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'create_issue' }),
    ).not.toBeInTheDocument();
  });

  it('approves the call with the arguments as the person edited them', async () => {
    const user = userEvent.setup();
    answerAiChatToolCall.mockReturnValue(new Promise(() => {}));

    renderCard();

    fireEvent.change(screen.getByRole('textbox', { name: 'Arguments' }), {
      target: { value: '{"url":"https://billing.example.com","method":"PUT"}' },
    });
    await user.click(screen.getByRole('button', { name: 'Send request' }));

    expect(answerAiChatToolCall).toHaveBeenCalledWith({
      toolCallId: 'call-1',
      response: {
        decision: 'approve',
        arguments: { url: 'https://billing.example.com', method: 'PUT' },
      },
      optimisticToolOutput: undefined,
    });
    expect(screen.getByRole('button', { name: 'Skip' })).toBeDisabled();
  });

  it('cannot approve arguments that are not a JSON object', () => {
    renderCard();

    fireEvent.change(screen.getByRole('textbox', { name: 'Arguments' }), {
      target: { value: '{"url":' },
    });

    expect(screen.getByRole('button', { name: 'Send request' })).toBeDisabled();
    expect(
      screen.getByText('Arguments must be a valid JSON object.'),
    ).toBeInTheDocument();
  });

  it('cannot approve arguments that are valid JSON but not an object', () => {
    renderCard();

    fireEvent.change(screen.getByRole('textbox', { name: 'Arguments' }), {
      target: { value: '[]' },
    });

    expect(screen.getByRole('button', { name: 'Send request' })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Arguments must be a valid JSON object.',
    );
  });

  it('keeps every edit to one composite field when approving a record', async () => {
    const user = userEvent.setup();
    answerAiChatToolCall.mockReturnValue(new Promise(() => {}));
    mockRecordFields.mockImplementation(({ values, onChange }) => {
      const name = values.name as Record<string, string>;

      return (
        <>
          <button
            onClick={() => onChange('name', { ...name, firstName: 'Grace' })}
          >
            Set first name
          </button>
          <button
            onClick={() => onChange('name', { ...name, lastName: 'Hopper' })}
          >
            Set last name
          </button>
        </>
      );
    });

    renderCard({
      proposal: {
        toolName: 'create_one_person',
        toolLabel: 'Create person',
        summary: 'Add the new contact',
        arguments: { name: { firstName: 'Ada', lastName: 'Lovelace' } },
        template: 'recordCreate',
        objectNameSingular: 'person',
      },
    });

    await user.click(screen.getByRole('button', { name: 'Set first name' }));
    await user.click(screen.getByRole('button', { name: 'Set last name' }));
    await user.click(screen.getByRole('button', { name: 'Create person' }));

    expect(answerAiChatToolCall).toHaveBeenCalledWith(
      expect.objectContaining({
        response: {
          decision: 'approve',
          arguments: { name: { firstName: 'Grace', lastName: 'Hopper' } },
        },
      }),
    );
  });

  it('rejects the call without asking for feedback', async () => {
    const user = userEvent.setup();
    answerAiChatToolCall.mockResolvedValue(true);

    renderCard();

    expect(
      screen.queryByRole('button', { name: 'Add feedback' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Skip' }));

    expect(answerAiChatToolCall).toHaveBeenCalledWith({
      toolCallId: 'call-1',
      response: { decision: 'reject' },
      optimisticToolOutput: {
        success: true,
        result: { status: 'rejected', proposal: PROPOSAL },
      },
    });
  });

  it.each(['frontComponent', 'generic'] as const)(
    'shows a %s publication preview and approves its unchanged revision',
    async (template) => {
      const user = userEvent.setup();
      let completeApproval: (answered: boolean) => void = () => {};
      answerAiChatToolCall.mockReturnValue(
        new Promise<boolean>((resolve) => {
          completeApproval = resolve;
        }),
      );
      const argumentsToApprove = {
        draftId: 'approved-draft',
        checksum: 'a'.repeat(64),
      };
      renderCard({
        proposal: {
          ...PROPOSAL,
          toolName: PUBLISH_FRONT_COMPONENT_TOOL_NAME,
          toolLabel: 'Save component',
          summary: 'Save Renewals as a dashboard component',
          arguments: argumentsToApprove,
          template,
        },
      });

      expect(
        screen.getByRole('region', { name: 'Preview of approved-draft' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('textbox', { name: 'Arguments' }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText(argumentsToApprove.checksum),
      ).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Publish' }));
      expect(answerAiChatToolCall).toHaveBeenCalledWith(
        expect.objectContaining({
          response: { decision: 'approve', arguments: argumentsToApprove },
        }),
      );
      expect(refreshFrontComponents).not.toHaveBeenCalled();
      await act(async () => completeApproval(true));
      await waitFor(() =>
        expect(refreshFrontComponents).toHaveBeenCalledTimes(1),
      );
    },
  );

  it('keeps ordinary tool arguments visible even when they contain a draft ID', () => {
    renderCard({
      proposal: { ...PROPOSAL, arguments: { draftId: 'other-tool-draft' } },
    });

    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Arguments' })).toHaveValue(
      JSON.stringify({ draftId: 'other-tool-draft' }, null, 2),
    );
  });

  it.each([undefined, '', 42])(
    'does not load a preview for invalid draft ID %s',
    (draftId) => {
      renderCard({
        proposal: {
          ...PROPOSAL,
          toolName: PUBLISH_FRONT_COMPONENT_TOOL_NAME,
          arguments: { draftId },
        },
      });

      expect(screen.queryByRole('region')).not.toBeInTheDocument();
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Could not load preview.',
      );
      expect(screen.getByRole('button', { name: 'Publish' })).toBeDisabled();
    },
  );

  it.each([
    {
      state: 'loading',
      preview: undefined,
      isRendered: false,
      error: undefined,
    },
    {
      state: 'rendering',
      preview: { isCurrent: true },
      isRendered: false,
      error: undefined,
    },
    {
      state: 'superseded',
      preview: { isCurrent: false },
      isRendered: true,
      error: undefined,
    },
    {
      state: 'failed',
      preview: { isCurrent: true },
      isRendered: true,
      error: 'Could not load preview.',
    },
  ])(
    'blocks approval when the preview is $state',
    async ({ preview, isRendered, error }) => {
      mockUsePreview.mockReturnValue({ preview, isRendered, error });
      renderCard({
        proposal: {
          ...PROPOSAL,
          template: 'frontComponent',
          arguments: { draftId: 'current' },
        },
      });

      expect(screen.getByRole('button', { name: 'Publish' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Skip' })).toBeEnabled();
      await userEvent.click(screen.getByRole('button', { name: 'Publish' }));
      expect(answerAiChatToolCall).not.toHaveBeenCalled();
    },
  );

  it('shows a server-authorized preview despite a stale disabled client flag', () => {
    mockIsFeatureEnabled.mockReturnValue(false);
    renderCard({
      proposal: {
        ...PROPOSAL,
        template: 'frontComponent',
        arguments: { draftId: 'current' },
      },
    });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Publish' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Skip' })).toBeEnabled();
    expect(
      screen.getByRole('region', { name: 'Preview of current' }),
    ).toBeInTheDocument();
  });

  it('does not refresh front components after approving another tool', async () => {
    const user = userEvent.setup();
    answerAiChatToolCall.mockResolvedValue(true);
    renderCard({
      proposal: {
        ...PROPOSAL,
        arguments: { draftId: 'current', checksum: 'a'.repeat(64) },
      },
    });
    await user.click(screen.getByRole('button', { name: 'Send request' }));
    expect(answerAiChatToolCall).toHaveBeenCalledTimes(1);
    expect(refreshFrontComponents).not.toHaveBeenCalled();
  });
});
