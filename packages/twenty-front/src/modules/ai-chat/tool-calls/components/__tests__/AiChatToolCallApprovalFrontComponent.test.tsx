import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode } from 'react';
import {
  ApprovalCard,
  type ApprovalCardPager,
  ApprovalCardPagerProvider,
} from 'twenty-ui/components/feedback';

import { AiChatToolCallApprovalFrontComponent } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalFrontComponent';
import { AiChatToolCallRequestPagerContext } from '@/ai-chat/tool-calls/contexts/AiChatToolCallRequestPagerContext';

type FrontComponentRendererStubProps = {
  frontComponentId: string;
  toolCallContext: { requestPager?: ApprovalCardPager };
  unavailableFallback?: ReactNode;
};

jest.mock('@/front-components/components/LazyFrontComponentRenderer', () => ({
  LazyFrontComponentRenderer: ({
    frontComponentId,
    toolCallContext,
    unavailableFallback,
  }: FrontComponentRendererStubProps) =>
    frontComponentId === 'unavailable-front-component-id' ? (
      unavailableFallback
    ) : (
      <button onClick={() => toolCallContext.requestPager?.onIndexChange(1)}>
        Next request from the component
      </button>
    ),
}));

const renderFrontComponent = ({
  pager,
  isFrontComponentUnavailable = false,
}: {
  pager: ApprovalCardPager | null;
  isFrontComponentUnavailable?: boolean;
}) =>
  render(
    <AiChatToolCallRequestPagerContext.Provider value={pager}>
      <ApprovalCardPagerProvider pager={pager}>
        <AiChatToolCallApprovalFrontComponent
          frontComponentId={
            isFrontComponentUnavailable
              ? 'unavailable-front-component-id'
              : 'front-component-id'
          }
          toolCall={{
            toolCallId: 'call-1',
            toolName: 'app_tool_decide_cal_booking',
            status: 'approval-requested',
          }}
          onToolCallApprovalAnswer={jest.fn()}
          fallback={<ApprovalCard title="Decline booking" />}
        />
      </ApprovalCardPagerProvider>
    </AiChatToolCallRequestPagerContext.Provider>,
  );

const buildPager = (onIndexChange = jest.fn()): ApprovalCardPager => ({
  'aria-label': 'Requests',
  index: 0,
  count: 2,
  onIndexChange,
  positionText: '1/2',
  previousLabel: 'Previous request',
  nextLabel: 'Next request',
});

describe('AiChatToolCallApprovalFrontComponent', () => {
  it('shows the request the component asks for', async () => {
    const onIndexChange = jest.fn();

    renderFrontComponent({ pager: buildPager(onIndexChange) });

    await userEvent.click(
      screen.getByRole('button', { name: 'Next request from the component' }),
    );

    expect(onIndexChange).toHaveBeenCalledWith(1);
  });

  it('shows the pager on the standard card when the component is unavailable', () => {
    renderFrontComponent({
      pager: buildPager(),
      isFrontComponentUnavailable: true,
    });

    expect(screen.getByText('Decline booking')).toBeVisible();
    expect(screen.getByRole('group', { name: 'Requests' })).toBeVisible();
  });

  it('shows no pager when the call is the only request', () => {
    renderFrontComponent({
      pager: null,
      isFrontComponentUnavailable: true,
    });

    expect(screen.getByText('Decline booking')).toBeVisible();
    expect(screen.queryByRole('group', { name: 'Requests' })).toBeNull();
  });
});
