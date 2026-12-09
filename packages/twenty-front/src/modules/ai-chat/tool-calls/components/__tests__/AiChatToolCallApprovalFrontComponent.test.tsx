import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  type ApprovalCardPager,
  ApprovalCardPagerProvider,
} from 'twenty-ui/components/feedback';

import { AiChatToolCallApprovalFrontComponent } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalFrontComponent';
import { AiChatToolCallRequestPagerContext } from '@/ai-chat/tool-calls/contexts/AiChatToolCallRequestPagerContext';

type FrontComponentRendererStubProps = {
  toolCallRequestPager?: ApprovalCardPager;
};

jest.mock('@/front-components/components/LazyFrontComponentRenderer', () => ({
  LazyFrontComponentRenderer: ({
    toolCallRequestPager,
  }: FrontComponentRendererStubProps) => (
    <>
      <button onClick={() => toolCallRequestPager?.onDrawnChange?.(true)}>
        Draw the pager in the component
      </button>
      <button onClick={() => toolCallRequestPager?.onIndexChange(1)}>
        Next request from the component
      </button>
    </>
  ),
}));

const renderFrontComponent = (pager: ApprovalCardPager | null) =>
  render(
    <AiChatToolCallRequestPagerContext.Provider value={pager}>
      <ApprovalCardPagerProvider pager={pager}>
        <AiChatToolCallApprovalFrontComponent
          frontComponentId="front-component-id"
          toolCall={{
            toolCallId: 'call-1',
            toolName: 'app_tool_decide_cal_booking',
            status: 'approval-requested',
          }}
          onToolCallApprovalAnswer={jest.fn()}
          fallback={null}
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
  it('shows the pager under the component until the component draws it', async () => {
    renderFrontComponent(buildPager());

    expect(screen.getByRole('group', { name: 'Requests' })).toBeVisible();

    await userEvent.click(
      screen.getByRole('button', { name: 'Draw the pager in the component' }),
    );

    expect(screen.queryByRole('group', { name: 'Requests' })).toBeNull();
  });

  it('shows the request the component asks for', async () => {
    const onIndexChange = jest.fn();

    renderFrontComponent(buildPager(onIndexChange));

    await userEvent.click(
      screen.getByRole('button', { name: 'Next request from the component' }),
    );

    expect(onIndexChange).toHaveBeenCalledWith(1);
  });

  it('shows no pager when the call is the only request', () => {
    renderFrontComponent(null);

    expect(screen.queryByRole('group', { name: 'Requests' })).toBeNull();
  });
});
