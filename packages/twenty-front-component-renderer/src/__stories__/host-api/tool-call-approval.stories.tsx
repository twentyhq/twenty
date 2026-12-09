import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { FrontComponentRenderer } from '@/host/components/FrontComponentRenderer';
import {
  FRONT_COMPONENT_STORY_DEFAULT_ARGS,
  FRONT_COMPONENT_STORY_DEFAULT_EXECUTION_CONTEXT,
  hostApiMocks,
  resetFrontComponentStoryMocks,
} from '@/__stories__/shared/test-utils/createFrontComponentStoryMeta';
import { runFrontComponentStory } from '@/__stories__/shared/test-utils/runFrontComponentStory';
import {
  HOST_API_TIMEOUT,
  INTERACTION_TIMEOUT,
  MOUNT_TIMEOUT,
} from '@/__stories__/shared/test-utils/timeouts';
import { waitForSandboxRoundTrip } from '@/__stories__/shared/test-utils/waitForSandboxRoundTrip';
import { hoverUntilTooltipOpens } from '@/__stories__/twenty-ui-gallery/utils/hoverUntilTooltipOpens';

const meta: Meta<typeof FrontComponentRenderer> = {
  title: 'FrontComponent/HostApi/ToolCallApproval',
  component: FrontComponentRenderer,
  parameters: { layout: 'centered' },
  args: FRONT_COMPONENT_STORY_DEFAULT_ARGS,
  beforeEach: resetFrontComponentStoryMocks,
};

export default meta;

type Story = StoryObj<typeof FrontComponentRenderer>;

const toolCallApprovalStory = runFrontComponentStory({
  frontComponentBundleName: 'host-api-tool-call-approval',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole(
        'button',
        { name: 'Decline' },
        { timeout: MOUNT_TIMEOUT },
      ),
    );

    await waitFor(
      () => {
        expect(hostApiMocks.answerToolCallApproval).toHaveBeenCalledWith({
          decision: 'approve',
          arguments: { bookingId: 'booking-1', decision: 'DECLINE' },
        });
      },
      { timeout: HOST_API_TIMEOUT },
    );
  },
});

export const ToolCallApproval: Story = {
  ...toolCallApprovalStory,
  args: {
    ...toolCallApprovalStory.args,
    executionContext: {
      ...FRONT_COMPONENT_STORY_DEFAULT_EXECUTION_CONTEXT,
      frontComponentId: 'host-api-tool-call-approval',
      toolCall: {
        toolCallId: 'call-1',
        toolName: 'app_tool_decide_cal_booking',
        status: 'approval-requested',
        input: { bookingId: 'booking-1', decision: 'APPROVE' },
      },
    },
  },
};

const toolCallApprovalAmongRequestsStory = runFrontComponentStory({
  frontComponentBundleName: 'host-api-tool-call-approval',
  play: async ({ canvasElement }) => {
    const user = userEvent.setup();
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    const requests = await canvas.findByRole(
      'group',
      { name: 'Requests' },
      { timeout: MOUNT_TIMEOUT },
    );

    await expect(requests).toHaveTextContent('2/3');

    await waitForSandboxRoundTrip();
    await hoverUntilTooltipOpens({
      user,
      hoverTarget: requests,
      expectTooltipOpen: () =>
        waitFor(
          () => {
            expect(
              page.getByText('Nothing runs until every request is answered'),
            ).toBeVisible();
          },
          { timeout: INTERACTION_TIMEOUT },
        ),
    });

    await user.click(
      within(requests).getByRole('button', { name: 'Next request' }),
    );

    await waitFor(
      () => {
        expect(hostApiMocks.changeToolCallRequestIndex).toHaveBeenCalledWith(2);
      },
      { timeout: HOST_API_TIMEOUT },
    );
  },
});

export const ToolCallApprovalAmongRequests: Story = {
  ...toolCallApprovalAmongRequestsStory,
  args: {
    ...toolCallApprovalAmongRequestsStory.args,
    executionContext: {
      ...FRONT_COMPONENT_STORY_DEFAULT_EXECUTION_CONTEXT,
      frontComponentId: 'host-api-tool-call-approval',
      toolCall: {
        toolCallId: 'call-1',
        toolName: 'app_tool_decide_cal_booking',
        status: 'approval-requested',
        input: { bookingId: 'booking-1', decision: 'APPROVE' },
      },
      toolCallRequestPager: {
        'aria-label': 'Requests',
        index: 1,
        count: 3,
        positionText: '2/3',
        previousLabel: 'Previous request',
        nextLabel: 'Next request',
        tooltip: 'Nothing runs until every request is answered',
      },
    },
  },
};
