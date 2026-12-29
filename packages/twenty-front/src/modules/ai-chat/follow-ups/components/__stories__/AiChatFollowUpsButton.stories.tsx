import { MockedProvider } from '@apollo/client/testing/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { createStore, Provider } from 'jotai';
import { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { AiChatFollowUpsButton } from '@/ai-chat/follow-ups/components/AiChatFollowUpsButton';
import { aiChatThreadFollowUpsFamilyState } from '@/ai-chat/states/server/aiChatThreadFollowUpsFamilyState';
import { AiChatTestInstance } from '@/ai-chat/testing/AiChatTestInstance';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import {
  DeleteChatFollowUpDocument,
  type GetChatMessagesQuery,
} from '~/generated-metadata/graphql';

type FollowUp = GetChatMessagesQuery['chatFollowUps'][number];

const THREAD_ID = 'story-thread';

const FOLLOW_UPS: FollowUp[] = [
  {
    __typename: 'ChatFollowUp',
    id: 'once',
    instructions: 'Check whether Acme replied to the proposal',
    runsOnceAt: '2030-03-04T09:00:00.000Z',
    cronPattern: null,
    recordEventName: null,
    appEventLabel: null,
    appEventApplicationName: null,
    expiresAt: null,
  },
  {
    __typename: 'ChatFollowUp',
    id: 'weekly',
    instructions:
      'Review the open opportunities and list the ones without activity for two weeks',
    runsOnceAt: null,
    cronPattern: '0 9 * * 1',
    recordEventName: null,
    appEventLabel: null,
    appEventApplicationName: null,
    expiresAt: '2030-04-01T09:00:00.000Z',
  },
  {
    __typename: 'ChatFollowUp',
    id: 'won',
    instructions: 'Tell me when a deal is won',
    runsOnceAt: null,
    cronPattern: null,
    recordEventName: 'opportunity.updated',
    appEventLabel: null,
    appEventApplicationName: null,
    expiresAt: '2030-04-01T09:00:00.000Z',
  },
  {
    __typename: 'ChatFollowUp',
    id: 'reply',
    instructions: 'Tell me when Jane replies',
    runsOnceAt: null,
    cronPattern: null,
    recordEventName: null,
    appEventLabel: 'Message received',
    appEventApplicationName: 'LinkedIn',
    expiresAt: '2030-04-01T09:00:00.000Z',
  },
];

const FollowUpsStory = ({
  followUps,
  onRemove,
}: {
  followUps: FollowUp[];
  onRemove?: (id: string) => void;
}) => {
  const [store] = useState(() => {
    const storyStore = createStore();
    storyStore.set(
      aiChatThreadFollowUpsFamilyState.atomFamily({ threadId: THREAD_ID }),
      followUps,
    );
    return storyStore;
  });

  return (
    <Provider store={store}>
      <AiChatTestInstance threadId={THREAD_ID}>
        <MockedProvider
          mocks={[
            {
              request: {
                query: DeleteChatFollowUpDocument,
                variables: { threadId: THREAD_ID, id: 'weekly' },
              },
              result: () => {
                onRemove?.('weekly');
                return { data: { deleteChatFollowUp: true } };
              },
            },
          ]}
        >
          <AiChatFollowUpsButton />
        </MockedProvider>
      </AiChatTestInstance>
    </Provider>
  );
};

const meta = {
  title: 'Modules/AI/AiChatFollowUpsButton',
  component: FollowUpsStory,
  decorators: [ToastDecorator, ComponentDecorator],
  args: { followUps: FOLLOW_UPS, onRemove: fn() },
} satisfies Meta<typeof FollowUpsStory>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await body.findByRole('button', { name: 'Follow-ups, 4 active' }),
    );
    await waitFor(() =>
      expect(
        body.getByText('Check whether Acme replied to the proposal'),
      ).toBeVisible(),
    );
    expect(await body.findByText(/UTC only on Monday · Until/)).toBeVisible();

    expect(body.getByText(/Record is updated · Until/)).toBeVisible();
    expect(body.getByText(/LinkedIn · Message received · Until/)).toBeVisible();

    for (const removeButton of body.getAllByRole('button', {
      name: 'Remove follow-up',
    })) {
      expect(removeButton).not.toHaveFocus();
    }

    await userEvent.click(
      body.getAllByRole('button', { name: 'Remove follow-up' })[1],
    );
    await waitFor(() => expect(args.onRemove).toHaveBeenCalledWith('weekly'));
    expect(args.onRemove).toHaveBeenCalledTimes(1);
  },
};

export const Empty: Story = {
  args: { followUps: [] },
  play: async ({ canvasElement }) => {
    expect(within(canvasElement).queryByRole('button')).not.toBeInTheDocument();
  },
};
