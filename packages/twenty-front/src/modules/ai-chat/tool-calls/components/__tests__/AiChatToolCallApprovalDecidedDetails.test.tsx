import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import {
  type ProposeToolCallToolResult,
  type ProposedToolCall,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { AiChatToolCallApprovalDecidedDetails } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalDecidedDetails';

jest.mock('@/ai-chat/tool-calls/hooks/useFrontComponentIdByToolName', () => ({
  useFrontComponentIdByToolName: () =>
    new Map([['decline_booking', 'front-component-1']]),
}));

jest.mock('@/front-components/components/LazyFrontComponentRenderer', () => ({
  LazyFrontComponentRenderer: () => <div>App component</div>,
}));

const APP_TOOL_PROPOSAL: ProposedToolCall = {
  toolName: 'decline_booking',
  toolLabel: 'Decline booking',
  summary: 'Decline the intro call with Ada',
  arguments: { bookingId: 'booking-1' },
  template: 'generic',
};

const renderDecidedDetails = (
  result: Omit<ProposeToolCallToolResult, 'proposal'>,
) =>
  render(
    <I18nProvider i18n={i18n}>
      <Provider store={createStore()}>
        <AiChatToolCallApprovalDecidedDetails
          toolCallId="call-1"
          result={{ ...result, proposal: APP_TOOL_PROPOSAL }}
        />
      </Provider>
    </I18nProvider>,
  );

describe('AiChatToolCallApprovalDecidedDetails', () => {
  it('shows the decision, arguments and feedback of an app tool instead of its component', () => {
    renderDecidedDetails({
      status: 'rejected',
      feedback: 'Wait for the signed quote',
    });

    expect(screen.getByText('Rejected')).toBeInTheDocument();
    expect(
      screen.getByText('Feedback: Wait for the signed quote'),
    ).toBeInTheDocument();
    expect(
      (
        screen.getByRole('textbox', {
          name: 'Arguments',
        }) as HTMLTextAreaElement
      ).value,
    ).toContain('booking-1');
    expect(screen.queryByText('App component')).not.toBeInTheDocument();
  });

  it.each<{
    status: ProposeToolCallToolResult['status'];
    error?: string;
    outcome?: string;
  }>([
    { status: 'approved' },
    {
      status: 'failed',
      error: 'Booking service unavailable',
      outcome: 'Booking service unavailable',
    },
    {
      status: 'conflict',
      outcome: 'The record changed since it was proposed, so nothing was run.',
    },
  ])('shows a $status call as approved', ({ status, error, outcome }) => {
    renderDecidedDetails({ status, error });

    expect(screen.getByText('Approved')).toBeInTheDocument();

    if (isDefined(outcome)) {
      expect(screen.getByText(outcome)).toBeInTheDocument();
    }
  });
});
