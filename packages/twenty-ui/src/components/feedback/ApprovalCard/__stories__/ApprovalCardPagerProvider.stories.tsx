import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';

import { ApprovalCard } from '@ui/components/feedback/ApprovalCard/ApprovalCard';
import { ApprovalCardPagerProvider } from '@ui/components/feedback/ApprovalCard/ApprovalCardPagerProvider';
import { type ApprovalCardPager } from '@ui/components/feedback/ApprovalCard/types/ApprovalCardPager';
import { Button } from '@ui/primitives/input/Button/Button';
import { findTooltip } from '@ui/primitives/surfaces/Tooltip/__stories__/findTooltip';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';
import { isDefined } from '@ui/utilities/utils/isDefined';

const REQUESTS = [
  {
    title: 'Decline booking',
    content: 'Intro call with Ada Lovelace, Tuesday 10:00',
    approveLabel: 'Decline',
  },
  {
    title: 'Send email',
    content: 'Welcome aboard: next steps',
    approveLabel: 'Send',
  },
  {
    title: 'Update person',
    content: 'Job title: Analyst → Lead engineer',
    approveLabel: 'Update',
  },
];

type RequestsExampleProps = Pick<ApprovalCardPager, 'tooltip'> & {
  hasActions?: boolean;
};

const RequestsExample = ({
  tooltip,
  hasActions = true,
}: RequestsExampleProps) => {
  const [index, setIndex] = useState(0);
  const request = REQUESTS[index];

  if (!isDefined(request)) {
    return null;
  }

  return (
    <ApprovalCardPagerProvider
      pager={{
        index,
        count: REQUESTS.length,
        onIndexChange: setIndex,
        positionText: `${index + 1}/${REQUESTS.length}`,
        previousLabel: 'Previous request',
        nextLabel: 'Next request',
        'aria-label': 'Requests',
        tooltip,
      }}
    >
      <ApprovalCard
        title={request.title}
        actions={
          hasActions && (
            <>
              <Button size="sm">Skip</Button>
              <Button size="sm" variant="solid" color="accent">
                {request.approveLabel}
              </Button>
            </>
          )
        }
      >
        {request.content}
      </ApprovalCard>
    </ApprovalCardPagerProvider>
  );
};

const meta: Meta<typeof ApprovalCardPagerProvider> = {
  id: 'ui-feedback-approvalcardpagerprovider',
  title: 'UI/Components/Feedback/ApprovalCardPagerProvider',
  component: ApprovalCardPagerProvider,
  decorators: [ComponentDecorator],
  parameters: {
    a11y: A11Y_DEFER_COLOR_CONTRAST,
    container: { width: 480 },
  },
  argTypes: {
    children: { control: false, table: { disable: true } },
    pager: { control: false },
  },
  render: () => <RequestsExample />,
};

export default meta;
type Story = StoryObj<typeof ApprovalCardPagerProvider>;

export const Display: Story = {};

export const Navigation: Story = {
  tags: ['!autodocs'],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const pager = within(canvas.getByRole('group', { name: 'Requests' }));

    await expect(pager.getByText('1/3')).toBeVisible();
    await expect(
      pager.getByRole('button', { name: 'Previous request' }),
    ).toBeDisabled();

    await userEvent.click(pager.getByRole('button', { name: 'Next request' }));

    await expect(pager.getByText('2/3')).toBeVisible();
    await expect(canvas.getByText('Send email')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Send' })).toBeVisible();
  },
};

export const WithTooltip: Story = {
  tags: ['!autodocs'],
  render: () => (
    <RequestsExample tooltip="Nothing runs until every request is answered" />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.hover(canvas.getByRole('group', { name: 'Requests' }));

    const tooltip = await findTooltip(canvasElement);

    await expect(tooltip).toHaveTextContent(
      'Nothing runs until every request is answered',
    );
  },
};

export const CardWithoutActions: Story = {
  tags: ['!autodocs'],
  render: () => <RequestsExample hasActions={false} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole('group', { name: 'Requests' })).toBeVisible();
  },
};

export const WithoutPager: Story = {
  tags: ['!autodocs'],
  render: () => (
    <ApprovalCardPagerProvider pager={null}>
      <ApprovalCard title="Decline booking">
        Intro call with Ada Lovelace, Tuesday 10:00
      </ApprovalCard>
    </ApprovalCardPagerProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText('Decline booking')).toBeVisible();
    await expect(canvas.queryByRole('group')).not.toBeInTheDocument();
  },
};

export const NestedCards: Story = {
  tags: ['!autodocs'],
  render: () => (
    <ApprovalCardPagerProvider
      pager={{
        index: 0,
        count: 2,
        onIndexChange: () => {},
        positionText: '1/2',
        previousLabel: 'Previous request',
        nextLabel: 'Next request',
        'aria-label': 'Requests',
      }}
    >
      <ApprovalCard title="Send email">
        <ApprovalCard title="Sent">Welcome aboard: next steps</ApprovalCard>
      </ApprovalCard>
    </ApprovalCardPagerProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getAllByRole('group', { name: 'Requests' }),
    ).toHaveLength(1);
  },
};
