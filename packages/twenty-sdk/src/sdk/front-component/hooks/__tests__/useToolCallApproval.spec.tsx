import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FRONT_COMPONENT_CONTEXT_KEY } from '@/sdk/front-component/constants/front-component-context-key';
import { frontComponentHostCommunicationApi } from '@/sdk/front-component/globals/frontComponentHostCommunicationApi';
import { useToolCallApproval } from '@/sdk/front-component/hooks/useToolCallApproval';
import { type FrontComponentExecutionContext } from '@/sdk/front-component/types/FrontComponentExecutionContext';
import { type FrontComponentToolCallStatus } from '@/sdk/front-component/types/FrontComponentToolCallStatus';

const buildExecutionContext = (
  status: FrontComponentToolCallStatus,
): FrontComponentExecutionContext => ({
  frontComponentId: 'front-component-id',
  userId: 'user-id',
  recordId: null,
  selectedRecordIds: [],
  timelineActivityId: null,
  colorScheme: 'light',
  toolCall: {
    toolCallId: 'call-1',
    toolName: 'app_tool_decide_cal_booking',
    status,
    input: { bookingId: 'booking-1', decision: 'APPROVE' },
  },
});

const renderUseToolCallApproval = (status: FrontComponentToolCallStatus) => {
  (globalThis as Record<string, unknown>)[FRONT_COMPONENT_CONTEXT_KEY] =
    buildExecutionContext(status);

  let toolCallApproval: ReturnType<typeof useToolCallApproval> | null = null;

  const ToolCallApprovalReader = () => {
    toolCallApproval = useToolCallApproval();

    return null;
  };

  renderToStaticMarkup(<ToolCallApprovalReader />);

  if (toolCallApproval === null) {
    throw new Error('useToolCallApproval did not render');
  }

  return toolCallApproval as ReturnType<typeof useToolCallApproval>;
};

afterEach(() => {
  delete (globalThis as Record<string, unknown>)[FRONT_COMPONENT_CONTEXT_KEY];
  delete frontComponentHostCommunicationApi.answerToolCallApproval;
});

describe('useToolCallApproval', () => {
  it('can answer only while the call awaits approval', () => {
    expect(renderUseToolCallApproval('approval-requested').canAnswer).toBe(
      true,
    );
    expect(renderUseToolCallApproval('approval-responded').canAnswer).toBe(
      false,
    );
    expect(renderUseToolCallApproval('output-available').canAnswer).toBe(false);
  });

  it('sends the decision and the final arguments to the host', async () => {
    const answerToolCallApproval = vi.fn().mockResolvedValue(true);
    frontComponentHostCommunicationApi.answerToolCallApproval =
      answerToolCallApproval;

    const { approve, reject } = renderUseToolCallApproval('approval-requested');

    await approve({ bookingId: 'booking-1', decision: 'DECLINE' });
    await approve();
    await reject();

    expect(answerToolCallApproval.mock.calls).toEqual([
      [
        {
          decision: 'approve',
          arguments: { bookingId: 'booking-1', decision: 'DECLINE' },
        },
      ],
      [{ decision: 'approve', arguments: undefined }],
      [{ decision: 'reject' }],
    ]);
  });

  it('fails when the host does not support approvals', async () => {
    const { reject } = renderUseToolCallApproval('approval-requested');

    await expect(reject()).rejects.toThrow(
      'answerToolCallApprovalFunction is not set',
    );
  });
});
