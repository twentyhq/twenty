import { type Meta, type StoryObj } from '@storybook/react-vite';
import { type CSSProperties } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { IconCalendarEvent } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import 'twenty-ui/style.css';

import {
  errorHandler,
  FRONT_COMPONENT_STORY_DEFAULT_ARGS,
  hostApiMocks,
  resetFrontComponentStoryMocks,
} from '@/__stories__/shared/test-utils/createFrontComponentStoryMeta';
import {
  HOST_API_TIMEOUT,
  MOUNT_TIMEOUT,
} from '@/__stories__/shared/test-utils/timeouts';
import { getBuiltStoryComponentPathForRender } from '@/__stories__/utils/getBuiltStoryComponentPathForRender';
import { FrontComponentRenderer } from '@/host/components/FrontComponentRenderer';

const CARD_WIDTH = 480;

const answerToolCallApproval = fn(async () => true);

const HOST_API = { ...hostApiMocks, answerToolCallApproval };

const meta: Meta<typeof FrontComponentRenderer> = {
  title: 'FrontComponent/HostApi/ToolCallApproval',
  component: FrontComponentRenderer,
  parameters: { layout: 'centered' },
  args: FRONT_COMPONENT_STORY_DEFAULT_ARGS,
  beforeEach: () => {
    resetFrontComponentStoryMocks();
    answerToolCallApproval.mockClear();
  },
};

export default meta;

type Story = StoryObj<typeof FrontComponentRenderer>;

const renderBuiltInAndAppCards = (containerStyle?: CSSProperties) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 24,
      ...containerStyle,
    }}
  >
    <div data-testid="built-in-card" style={{ width: CARD_WIDTH }}>
      <ApprovalCard
        title="Decline booking"
        icon={<IconCalendarEvent size={16} />}
        hint="The guest gets a cancellation email"
        actions={
          <>
            <Button size="sm">Keep it</Button>
            <Button size="sm" variant="solid" color="danger">
              Decline
            </Button>
          </>
        }
      >
        Intro call with Ada, Tuesday 10:00
      </ApprovalCard>
    </div>
    <div data-testid="app-card" style={{ width: CARD_WIDTH }}>
      <FrontComponentRenderer
        componentUrl={getBuiltStoryComponentPathForRender(
          'host-api-tool-call-approval.front-component',
        )}
        applicationAccessToken={
          FRONT_COMPONENT_STORY_DEFAULT_ARGS.applicationAccessToken
        }
        executionContext={{
          frontComponentId: 'host-api-tool-call-approval',
          userId: null,
          recordId: null,
          selectedRecordIds: [],
          timelineActivityId: null,
          colorScheme: 'light',
          toolCall: {
            toolCallId: 'call-1',
            toolName: 'app_tool_decide_cal_booking',
            status: 'approval-requested',
            input: { bookingId: 'booking-1', decision: 'APPROVE' },
          },
        }}
        frontComponentHostCommunicationApi={HOST_API}
        onError={errorHandler}
        colorScheme="light"
      />
    </div>
  </div>
);

export const AppCardMatchesBuiltInCard: Story = {
  render: () => renderBuiltInAndAppCards(),
  play: async ({ canvasElement }) => {
    const appCard = within(within(canvasElement).getByTestId('app-card'));

    const declineButton = await appCard.findByRole(
      'button',
      { name: 'Decline' },
      { timeout: MOUNT_TIMEOUT },
    );

    await userEvent.click(declineButton);

    await waitFor(
      () => {
        expect(answerToolCallApproval).toHaveBeenCalledWith({
          decision: 'approve',
          arguments: { bookingId: 'booking-1', decision: 'DECLINE' },
        });
      },
      { timeout: HOST_API_TIMEOUT },
    );

    await waitFor(
      () => {
        expect(appCard.getByRole('button', { name: 'Keep it' })).toBeDisabled();
      },
      { timeout: HOST_API_TIMEOUT },
    );
  },
};

export const DockedAppCardMatchesBuiltInCard: Story = {
  render: () =>
    renderBuiltInAndAppCards({
      ['--approval-card-bottom-border-width' as string]: '0',
      ['--approval-card-bottom-radius' as string]: '0',
    }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await within(canvas.getByTestId('app-card')).findByRole(
      'button',
      { name: 'Decline' },
      { timeout: MOUNT_TIMEOUT },
    );

    const getCardBottomBorderWidth = (testId: string) => {
      const card = Array.from(
        canvas.getByTestId(testId).querySelectorAll('div'),
      ).find((element) => getComputedStyle(element).borderTopWidth === '1px');

      return card === undefined
        ? null
        : getComputedStyle(card).borderBottomWidth;
    };

    expect(getCardBottomBorderWidth('built-in-card')).toBe('0px');
    expect(getCardBottomBorderWidth('app-card')).toBe('0px');
  },
};
